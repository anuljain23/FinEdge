import {Routes,Route,Navigate,useLocation} from 'react-router-dom';
import {useAuth} from './auth/AuthContext';
import AuthPage from './auth/AuthPage';
import Shell from './components/Shell';
import {Loading} from './components/UI';
import Dashboard from './pages/Dashboard';
import Transactions from './pages/Transactions';
import Budgets from './pages/Budgets';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';
function Private(){
  const {token,user}=useAuth(),location=useLocation();
  if(!token)return <Navigate to="/login" replace state={{from:location.pathname}}/>;
  if(!user)return <Loading/>;
  return <Shell/>;
}
export default function App(){return <Routes><Route path="/login" element={<AuthPage/>}/><Route path="/register" element={<AuthPage signup/>}/><Route path="/app" element={<Private/>}><Route index element={<Dashboard/>}/><Route path="transactions" element={<Transactions/>}/><Route path="budgets" element={<Budgets/>}/><Route path="analytics" element={<Analytics/>}/><Route path="settings" element={<Settings/>}/></Route><Route path="*" element={<Navigate to="/app" replace/>}/></Routes>;}
