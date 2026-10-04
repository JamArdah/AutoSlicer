import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles.css";
import { LocalDataProvider, PrivacyGate } from './components/LocalDataContext';

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <LocalDataProvider><PrivacyGate><App /></PrivacyGate></LocalDataProvider>
  </React.StrictMode>
);
