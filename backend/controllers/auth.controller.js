import User from "../models/User.model.js";
import College from "../models/College.model.js";
import EmailVerification from "../models/EmailVerification.model.js";
import PasswordReset from "../models/PasswordReset.model.js";

import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import crypto, { verify } from "node:crypto";

import generateOtp from "../utils/generateOtp.js";
import generateJwtToken from "../utils/generateJwtToken.js";
import sendEmail from "../utils/sendEmail.js";
import asyncHandler from "../utils/asyncHandler.js";

// function to register user
export const registerUser = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    collegeId,
    department,
    studyYear
  } = req.body;

  // 1. Validate required fields
  if (
    !name?.trim() ||
    !email?.trim() ||
    !password ||
    !collegeId ||
    !department?.trim() ||
    studyYear == null
  ) {
    return res.status(400).json({
      success: false,
      message: "Please provide all required fields."
    });
  }

  // 2. Normalize email
  const normalizedEmail = email.trim().toLowerCase();

  // 3. Validate study year
  if (!Number.isInteger(studyYear) || studyYear < 1 || studyYear > 4) {
    return res.status(400).json({
      success: false,
      message: "Study year must be an integer between 1 and 4."
    });
  }

  // 4. Validate college
  const college = await College.findOne({
    _id: collegeId,
    isActive: true
  });

  if (!college) {
    return res.status(400).json({
      success: false,
      message: "Please select a valid, active college."
    });
  }

  // Validate email domain only if the college has configured domains
  if (college.emailDomains.length > 0) {
    const emailDomain = normalizedEmail.split("@").pop();

    const allowedDomains = college.emailDomains.map(
        domain => domain.toLowerCase()
    );

    if (!allowedDomains.includes(emailDomain)) {
        return res.status(400).json({
            success: false,
            message: "Please use an email address associated with your selected college."
        });
    }
  }

  // 5. Check whether user already exists
  const existingUser = await User.findOne({
    email: normalizedEmail
  });

  if (existingUser) {
    return res.status(409).json({
      success: false,
      message: "An account with this email already exists."
    });
  }

  // 6. Hash password
  const hashedPassword = await bcrypt.hash(password, 10);

  // 7. Create pending user
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash: hashedPassword,
    collegeId,
    department: department.trim(),
    studyYear
  });

  // 8. Generate OTP
  const otp = generateOtp();
  console.log("otp generated");

  // Hash OTP before storing it
  const otpHash = crypto
    .createHash("sha256")
    .update(otp)
    .digest("hex");

  // 9. Save verification record
  await EmailVerification.create({
    userId: user._id,
    otpHash,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    attempts: 0
  });

  // 10. Send OTP email
  await sendEmail({
    to: normalizedEmail,
    subject: "Verify your SkillSwap account",
    text: `Your SkillSwap verification OTP is ${otp}. It expires in 5 minutes. Do not share this code with anyone.`
  });

  console.log("otp sent successfully");

  // 11. Respond to frontend
  return res.status(201).json({
    success: true,
    message: "Registration successful. Please check your email for the verification OTP."
  });
});

// function to verify email by verifying otp
export const verifyEmail = asyncHandler(async(req,res) => {
  // extract email and otp send by user
  const {email , otp:userOtp} = req.body;

  //validate required fields
  if(!email?.trim() || !userOtp){
    return res.status(400).json({
      success: false,
      message: "Please provide all required fields."
    });
  }

  // 2. Normalize email
  const normalizedEmail = email.trim().toLowerCase();

  // check whether this user registered as pending user
  const userExist = await User.findOne({email:normalizedEmail});
  if(!userExist){
    return res.status(404).json({
      success: false,
      message: "User not found. Please register first."
    })
  }

  //check whether email is already verified
  if (userExist.emailVerified) {
    return res.status(400).json({
        success: false,
        message: "Email is already verified."
    });
  }

  // check whether email verification record exist
  const otpRecord = await EmailVerification.findOne({userId : userExist._id});
  if(!otpRecord){
    return res.status(400).json({
      success: false,
      message: "No active verification OTP found. Please request a new OTP."
    })
  }

  // check whether otp expired or not
  if (otpRecord.expiresAt.getTime() <= Date.now()) {
    await otpRecord.deleteOne();

    return res.status(400).json({
        success: false,
        message: "OTP has expired. Please request a new OTP."
    });
  }

  // check max attempts
  const MAX_ATTEMPTS = 3;

  if (otpRecord.attempts >= MAX_ATTEMPTS) {
    await otpRecord.deleteOne();
    return res.status(429).json({
        success: false,
        message: "Maximum OTP attempts exceeded. Please request a new OTP."
    });
  }

  // now compare otp for verification
  const otpHash = crypto
    .createHash("sha256")
    .update(userOtp)
    .digest("hex");

  if (otpHash !== otpRecord.otpHash) {
    otpRecord.attempts += 1;
    await otpRecord.save();

    return res.status(400).json({
        success: false,
        message: `Invalid OTP. ${MAX_ATTEMPTS - otpRecord.attempts} attempts remaining.`
    });
  }

  // now since the user verified their email we will update it to database
  userExist.emailVerified = true;
  userExist.emailVerifiedAt = new Date();
  userExist.accountStatus = "active";

  await userExist.save();

  // Delete OTP so it cannot be reused
  await otpRecord.deleteOne();

  // Generate JWT
  const token = await generateJwtToken(userExist._id);

  // Set the cookie
  res.cookie("accessToken", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/"
  });

  // Send success response
  return res.status(200).json({
    success: true,
    message: "Email verified successfully. You are now logged in.",
    token,
    user: {
        id: userExist._id,
        name: userExist.name,
        email: userExist.email,
        collegeId: userExist.collegeId
    }
  });
});

// function to resend otp
export const resendOtp = asyncHandler(async(req,res) => {
  //extract email
  const {email} = req.body;

  //validate required field
  if(!email?.trim()){
    return res.status(400).json({
      success: false,
      message: "Please provide all required fields."
    });
  }

  // 2. Normalize email
  const normalizedEmail = email.trim().toLowerCase();

  // check whether this user registered as pending user
  const userExist = await User.findOne({email:normalizedEmail});
  if(!userExist){
    return res.status(404).json({
      success: false,
      message: "User not found. Please register first."
    })
  }

  //check whether email is already verified
  if (userExist.emailVerified) {
    return res.status(400).json({
        success: false,
        message: "Email is already verified."
    });
  }

  // check whether email verification record exist
  const otpRecord = await EmailVerification.findOne({userId : userExist._id});
  if(!otpRecord){
    return res.status(400).json({
      success: false,
      message: "No active verification OTP found. Please request a new OTP."
    })
  }

  // check max attempts
  const MAX_ATTEMPTS = 3;

  if (otpRecord.attempts >= MAX_ATTEMPTS) {
    await otpRecord.deleteOne();
    return res.status(429).json({
        success: false,
        message: "Maximum OTP attempts exceeded. Please request a new OTP."
    });
  }

  // Generate new OTP
  const otp = generateOtp();
  console.log("otp generated");

  // Hash OTP before storing it
  const otpHash = crypto
    .createHash("sha256")
    .update(otp)
    .digest("hex");

  // Update the verification record and save to database
  otpRecord.otpHash = otpHash;
  otpRecord.expiresAt = new Date(Date.now() + 5 * 60 * 1000);
  otpRecord.attempts += 1;
  await otpRecord.save();

  // 10. Send OTP email
  await sendEmail({
    to: normalizedEmail,
    subject: "Verify your SkillSwap account",
    text: `Your SkillSwap verification OTP is ${otp}. It expires in 5 minutes. Do not share this code with anyone.`
  });
  console.log("otp sent successfully");

  return res.status(200).json({
    success: true,
    message: "A new OTP has been sent to your email."
  });
});


//function to login the user
export const loginUser = asyncHandler(async (req, res) => {
  const { email, password:enteredPassword } = req.body;

  // 1. Validate required fields
  if (
    typeof email !== "string" ||
    !email.trim() ||
    typeof enteredPassword !== "string" ||
    !enteredPassword
  ) {
    return res.status(400).json({
      success: false,
      message: "Please provide all required fields."
    });
  }

  // 2. Normalize email
  const normalizedEmail = email.trim().toLowerCase();

  // 3. Find the user
  const userExist = await User.findOne({
    email: normalizedEmail
  }).select("+passwordHash");

  if (!userExist) {
    return res.status(401).json({
      success: false,
      message: "Invalid email or password."
    });
  }

  // 4. Check email verification
  if (!userExist.emailVerified) {
    return res.status(403).json({
      success: false,
      message: "Please verify your email first."
    });
  }

  // 5. Compare password with stored hash
  const isMatch = await bcrypt.compare(
    enteredPassword,
    userExist.passwordHash
  );

  if (!isMatch) {
    return res.status(401).json({
      success: false,
      message: "Invalid email or password."
    });
  }

  // 6. Generate JWT
  const token = await generateJwtToken(userExist._id);

  // 7. Set the cookie
  res.cookie("accessToken", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/"
    });


  // 8. Return success response
  return res.status(200).json({
    success: true,
    message: "You are now logged in.",
    token,
    user: {
      id: userExist._id,
      name: userExist.name,
      email: userExist.email,
      collegeId: userExist.collegeId
    }
  });
});


// function to logout the user
export const logoutUser = asyncHandler(async (req, res) => {
    res.clearCookie("accessToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/"
    });

    return res.status(200).json({
        success: true,
        message: "You have been logged out successfully."
    });
});

//funtion to return current user 
export const getCurrentUser = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.userId)
        .select("_id name role")
        .lean();

    if (!user) {
        const error = new Error("User not found.");
        error.statusCode = 404;
        throw error;
    }

    return res.status(200).json({
        success: true,
        user
    });
});

//function to reset existing password to set a new password
export const resetPassword = asyncHandler(async(req,res) => {
  const {oldPassword,newPassword} =  req.body;

  // Validate input
  if (!oldPassword || !newPassword) {
    return res.status(400).json({
      success: false,
      message: "Old password and new password are required."
    });
  }

  //find authenticated user
  const user = await User.findById(req.user.userId);
  if (!user) {
    return res.status(404).json({
      success: false,
      message: "User not found."
    });
  }

  // verify old password
  const isMatch = await bcrypt.compare(
    oldPassword,
    user.passwordHash
  );

  if (!isMatch) {
    return res.status(401).json({
      success: false,
      message: "Invalid Current Password."
    });
  }

  // Prevent setting the same password
  const isSamePassword = await bcrypt.compare(
    newPassword,
    user.passwordHash
  );

  if (isSamePassword) {
    return res.status(400).json({
      success: false,
      message: "New password must be different from the old password."
    });
  }

  // update user password to new password
  const newHashedPassword = await bcrypt.hash(newPassword, 10);
  user.passwordHash = newHashedPassword;
  await user.save();

  return res.status(200).json({
        success: true,
        message: "Password changed successfully."
  });  
});

//function to forgot password
export const forgotPassword = asyncHandler(async(req,res) => {
  //extract and validate email
  const {email} = req.body;
  if(!email?.trim()){
    return res.status(400).json({
      success: false,
      message: "Please provide required fields."
    });
  }
  
  //find the user and check whether user exist and user is a verified user
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({
    email: normalizedEmail
  });
  if(!user || !user.emailVerified){
    return res.status(400).json({
      success: false,
      message: "Either user not exist or unverified"
    });
  }

  // Generate OTP
  const otp = generateOtp();
  console.log("otp generated");

  // Hash OTP before storing it
  const otpHash = crypto
    .createHash("sha256")
    .update(otp)
    .digest("hex");

  //check whether existing password reset record exists
  const existingRecord = await PasswordReset.findOne({
    userId: user._id
  });
  if(!existingRecord){
    const passwordReset = await PasswordReset.create({
      userId: user._id,
      otpHash: otpHash,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      attempts: 0,
      verified: false
    });
  }
  else{
    existingRecord.otpHash = otpHash;
    existingRecord.expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    existingRecord.attempts = 0;
    existingRecord.verified = false;
    existingRecord.resetTokenHash = null;
    existingRecord.resetTokenExpiresAt = null;
    await existingRecord.save();
  }

  // Send password reset OTP email
  await sendEmail({
    to: normalizedEmail,
    subject: "SkillSwap - Password Reset OTP",
    text: `Your SkillSwap password reset OTP is ${otp}. It expires in 5 minutes. Do not share this code with anyone. If you did not request a password reset, please ignore this email.`
  });
  console.log("Password reset OTP sent successfully");

  return res.status(200).json({
    success: true,
    message: "If an eligible account exists, password reset instructions have been sent to your email."
  });
});


// Function to verify password reset OTP and generate reset token
export const verifyResetOtp = asyncHandler(async (req, res) => {

  // Extract email and OTP from request body
  const { email, otp:enteredOtp } = req.body;

  // Validate required fields
  if (!email?.trim() || !enteredOtp?.trim()) {
    return res.status(400).json({
      success: false,
      message: "Email and OTP are required."
    });
  }

  // Normalize email
  const normalizedEmail = email.trim().toLowerCase();

  // Find user using email
  const user = await User.findOne({
    email: normalizedEmail
  });

  if (!user || !user.emailVerified) {
    return res.status(400).json({
      success: false,
      message: "Invalid or expired OTP."
    });
  }

  // Find password reset record associated with user
  const passwordResetRecord = await PasswordReset.findOne({
    userId: user._id
  });

  // Check whether password reset record exists
  if (!passwordResetRecord) {
    return res.status(400).json({
      success: false,
      message: "Invalid or expired OTP. Please request a new OTP."
    });
  }

  // Check whether OTP has expired
  if (passwordResetRecord.expiresAt.getTime() <= Date.now()) {

    await passwordResetRecord.deleteOne();

    return res.status(400).json({
      success: false,
      message: "OTP has expired. Please request a new OTP."
    });
  }

  // Check whether OTP was already verified
  if (passwordResetRecord.verified) {
    return res.status(400).json({
      success: false,
      message: "OTP has already been verified."
    });
  }

  // Maximum allowed incorrect OTP attempts
  const MAX_ATTEMPTS = 3;

  // Check maximum attempts
  if (passwordResetRecord.attempts >= MAX_ATTEMPTS) {

    await passwordResetRecord.deleteOne();

    return res.status(429).json({
      success: false,
      message: "Maximum OTP attempts exceeded. Please request a new OTP."
    });
  }

  // Hash OTP entered by user using SHA-256
  const enteredOtpHash = crypto
    .createHash("sha256")
    .update(enteredOtp)
    .digest("hex");

  // Compare entered OTP hash with stored OTP hash
  const isMatch = enteredOtpHash === passwordResetRecord.otpHash;

  // Handle incorrect OTP
  if (!isMatch) {

    // Increment incorrect attempt counter
    passwordResetRecord.attempts += 1;

    await passwordResetRecord.save();

    // Delete record if maximum attempts reached
    if (passwordResetRecord.attempts >= MAX_ATTEMPTS) {

      await passwordResetRecord.deleteOne();

      return res.status(429).json({
        success: false,
        message: "Maximum OTP attempts exceeded. Please request a new OTP."
      });
    }

    return res.status(400).json({
      success: false,
      message: "Invalid OTP."
    });
  }

  // Mark OTP as verified
  passwordResetRecord.verified = true;

  // Generate cryptographically secure random reset token
  const resetToken = crypto.randomBytes(32).toString("hex");

  // Hash reset token before storing it in database
  const resetTokenHash = crypto
    .createHash("sha256")
    .update(resetToken)
    .digest("hex");

  // Store hashed reset token
  passwordResetRecord.resetTokenHash = resetTokenHash;

  // Set reset token expiry to 10 minutes
  passwordResetRecord.resetTokenExpiresAt =
    new Date(Date.now() + 10 * 60 * 1000);

  // Save verified status and reset token information
  await passwordResetRecord.save();

  // Return original reset token to frontend
  return res.status(200).json({
    success: true,
    message: "OTP verified successfully. You can now reset your password.",
    resetToken
  });

});


// function to set new password
export const setNewPassword = asyncHandler(async (req, res) => {

  // Extract reset token and new password
  const { newPassword,resetToken } = req.body;

  // Validate required fields
  if (!resetToken?.trim() || !newPassword?.trim()) {
    return res.status(400).json({
      success: false,
      message: "Reset token and new password are required."
    });
  }

  // Validate new password length
  if (newPassword.length < 8) {
    return res.status(400).json({
      success: false,
      message: "Password must be at least 8 characters long."
    });
  }

  // Hash the reset token received from frontend
  const resetTokenHash = crypto
    .createHash("sha256")
    .update(resetToken)
    .digest("hex");

  // Find password reset record using hashed reset token
  const passwordResetRecord = await PasswordReset.findOne({
    resetTokenHash: resetTokenHash
  });

  // Check whether reset token exists
  if (!passwordResetRecord) {
    return res.status(400).json({
      success: false,
      message: "Invalid reset token. Please restart the forgot password process."
    });
  }

  // Check whether OTP was successfully verified
  if (!passwordResetRecord.verified) {
    await passwordResetRecord.deleteOne();

    return res.status(400).json({
      success: false,
      message: "OTP verification required. Please restart the forgot password process."
    });
  }

  // Check whether reset token has expired
  if (
    !passwordResetRecord.resetTokenExpiresAt ||
    passwordResetRecord.resetTokenExpiresAt.getTime() <= Date.now()
  ) {

    // Delete expired password reset record
    await passwordResetRecord.deleteOne();

    return res.status(400).json({
      success: false,
      message: "Reset token has expired. Please restart the forgot password process."
    });
  }

  // Find the user associated with the password reset record
  const user = await User.findById(passwordResetRecord.userId).select("+passwordHash");

  if (!user) {
    await passwordResetRecord.deleteOne();

    return res.status(404).json({
      success: false,
      message: "User not found."
    });
  }

  // Prevent setting the same password
  const isSamePassword = await bcrypt.compare(
    newPassword,
    user.passwordHash
  );

  if (isSamePassword) {
    return res.status(400).json({
      success: false,
      message: "New password must be different from your current password."
    });
  }

  // Hash the new password using bcrypt
  const newPasswordHash = await bcrypt.hash(newPassword, 10);

  // Update user's password
  user.passwordHash = newPasswordHash;

  await user.save();

  // Delete password reset record to prevent token reuse
  await passwordResetRecord.deleteOne();

  return res.status(200).json({
    success: true,
    message: "Password reset successfully. Please log in with your new password."
  });

});
