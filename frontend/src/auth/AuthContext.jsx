import {createContext,useContext,useEffect,useState} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {api,setToken} from '../lib/api';

const AuthContext=createContext(null);
export function AuthProvider({children}){
  const client=useQueryClient();
  const [sessionToken,setSessionToken]=useState(()=>sessionStorage.getItem('finedge-token'));
  const [user,setUser]=useState(null);
  useEffect(()=>{
    setToken(sessionToken);
    if(!sessionToken){setUser(null);return;}
    let active=true;
    api.me().then(({data})=>{if(active)setUser(data);}).catch(()=>{
      if(active){sessionStorage.removeItem('finedge-token');setToken(null);setSessionToken(null);setUser(null);client.clear();}
    });
    return()=>{active=false;};
  },[sessionToken,client]);
  function saveSession(token,user){
    client.clear();setToken(token);sessionStorage.setItem('finedge-token',token);setUser(user);setSessionToken(token);
  }
  async function login(email,password){const {data}=await api.login({email,password});saveSession(data.token,data.user);}
  async function register(name,email,password){await api.register({name,email,password});await login(email,password);}
  function logout(){sessionStorage.removeItem('finedge-token');setToken(null);setSessionToken(null);setUser(null);client.clear();}
  return <AuthContext.Provider value={{token:sessionToken,user,login,register,logout,setUser}}>{children}</AuthContext.Provider>;
}
export function useAuth(){const context=useContext(AuthContext);if(!context)throw Error('AuthProvider missing');return context;}
