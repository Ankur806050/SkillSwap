import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { SkillCatalogueProvider } from "./context/SkillCatalogueContext";

import App from "./App";
import "./styles/global.css";

ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
        <BrowserRouter>
            <AuthProvider>
                <SkillCatalogueProvider>
                    <App />
                </SkillCatalogueProvider>
            </AuthProvider>
        </BrowserRouter>
    </React.StrictMode>
);