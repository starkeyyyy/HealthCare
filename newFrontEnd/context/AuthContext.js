import React, { createContext, useState, useEffect } from "react";
import * as SecureStore from "expo-secure-store";
import client from "../api/client";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      const storedUser = await SecureStore.getItemAsync("user");
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
      setLoading(false);
    };
    loadUser();
  }, []);

  const login = async (email, password) => {
    try {
      const { data } = await client.post("/auth/login", { email, password });
      setUser(data);
      await SecureStore.setItemAsync("token", data.token);
      await SecureStore.setItemAsync("user", JSON.stringify(data));
      return { success: true };
    } catch (error) {
      return { success: false, message: error.response?.data?.message || "Login failed" };
    }
  };

  const signUp = async (name , email, password) => {
    try{
      const { data } = await client.post("/auth/register", { name , email, password });
      setUser(data);
      await SecureStore.setItemAsync("token", data.token);
      await SecureStore.setItemAsync("user", JSON.stringify(data));
      return { success: true };
    }
    catch(error){
      return {success: false, message : error.response?.data?.message || "Sign Up Failed"}
    }
  }

  const logout = async () => {
    setUser(null);
    await SecureStore.deleteItemAsync("token");
    await SecureStore.deleteItemAsync("user");
  };

  return (
    <AuthContext.Provider value={{ user, login, signUp,  logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
