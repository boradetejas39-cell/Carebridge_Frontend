import React, { useState, useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./components/auth/Login";
import Register from "./components/auth/Register";
import PendingApproval from "./components/auth/PendingApproval";
import AppErrorBoundary from "./components/ui/AppErrorBoundary";

import AdminPanel from "./components/panels/AdminPanel";
import HospitalPanel from "./components/panels/HospitalPanel";
import ClinicPanel from "./components/panels/ClinicPanel";
import PatientPanel from "./components/panels/PatientPanel";

export default function App() {
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    console.log("[App] useEffect running");
    try {
      const savedUser = localStorage.getItem("user");
      console.log("[App] savedUser from localStorage:", savedUser ? "Found" : "Not found");
      if (savedUser) {
        const parsedUser = JSON.parse(savedUser);
        if (parsedUser && parsedUser.id) {
          setUser(parsedUser);
          
          // Polling user status and profile updates from Node.js backend
          const fetchUserStatus = async () => {
            try {
              const res = await fetch(`/api/users/${parsedUser.id}`);
              if (res.ok) {
                const data = await res.json();
                setUser(data);
                localStorage.setItem("user", JSON.stringify(data));
              } else if (res.status === 404) {
                setUser(null);
                localStorage.removeItem("user");
              }
            } catch (err) {
              console.error("Error fetching user status:", err);
            }
          };

          fetchUserStatus();
          const interval = setInterval(fetchUserStatus, 30000); // Poll every 30s
          return () => clearInterval(interval);
        } else {
          try {
            localStorage.removeItem("user");
          } catch (e) {
            console.error("Error removing user from localStorage:", e);
          }
          setUser(null);
        }
      }
    } catch (e) {
      console.error("Error accessing localStorage:", e);
      setUser(null);
    }
  }, []);

  const handleLogin = (userData: any) => {
    setUser(userData);
    try {
      localStorage.setItem("user", JSON.stringify(userData));
    } catch (e) {
      console.error("Error saving user to localStorage:", e);
    }
  };

  const handleLogout = () => {
    setUser(null);
    try {
      localStorage.removeItem("user");
    } catch (e) {
      console.error("Error removing user from localStorage:", e);
    }
  };

  const isApproved = user?.role === "admin" || user?.status === "active";

  return (
    <AppErrorBoundary>
      <Routes>
        <Route 
          path="/login" 
          element={user ? <Navigate to={`/${String(user.role || "")}`} /> : <Login onLogin={handleLogin} />} 
        />
        <Route 
          path="/register" 
          element={user ? <Navigate to={`/${String(user.role || "")}`} /> : <Register onLogin={handleLogin} />} 
        />
        <Route 
          path="/admin" 
          element={user?.role === "admin" ? <AdminPanel user={user} onLogout={handleLogout} /> : <Navigate to="/login" />} 
        />
        <Route 
          path="/hospital" 
          element={
            user?.role === "hospital" ? (
              isApproved ? (
                <HospitalPanel user={user} onLogout={handleLogout} />
              ) : (
                <PendingApproval user={user} onLogout={handleLogout} />
              )
            ) : (
              <Navigate to="/login" />
            )
          } 
        />
        <Route 
          path="/clinic" 
          element={
            user?.role === "clinic" ? (
              isApproved ? (
                <ClinicPanel user={user} onLogout={handleLogout} />
              ) : (
                <PendingApproval user={user} onLogout={handleLogout} />
              )
            ) : (
              <Navigate to="/login" />
            )
          } 
        />
        <Route 
          path="/patient" 
          element={user?.role === "patient" ? <PatientPanel user={user} onLogout={handleLogout} /> : <Navigate to="/login" />} 
        />
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </AppErrorBoundary>
  );
}
