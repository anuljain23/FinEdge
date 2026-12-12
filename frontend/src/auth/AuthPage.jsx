import {useState} from 'react';
import {Link,Navigate,useNavigate} from 'react-router-dom';
import {ChartNoAxesCombined,ArrowRight,ShieldCheck,Wallet,ChartPie} from 'lucide-react';
import {useAuth} from './AuthContext';
export default function AuthPage({signup=false}){
  const {token,login,register}=useAuth(),navigate=useNavigate();
  const [name,setName]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  if(token)return <Navigate replace to="/app"/>;
  async function submit(event){
    event.preventDefault();setError('');setBusy(true);
    try{if(signup)await register(name,email,password);else await login(email,password);navigate('/app',{replace:true});}
    catch(e){setError(e.message);}finally{setBusy(false);}
  }
  return <div className="auth-screen"><aside className="auth-aside"><div className="brand light"><span className="brand-logo"><ChartNoAxesCombined size={23}/></span>FinEdge</div><div><p className="eyebrow">PERSONAL FINANCE, SIMPLIFIED</p><h1>Take control of <em>your money.</em></h1><p>One beautiful place to track spending, set budgets, and understand your financial progress.</p><div className="auth-points"><span><Wallet size={19}/> Track every transaction</span><span><ChartPie size={19}/> See spending patterns</span><span><ShieldCheck size={19}/> Private, account-based insights</span></div></div><small>A clearer picture. Better decisions.</small></aside><main className="auth-main"><div className="auth-box"><div className="brand mobile-brand"><span className="brand-logo"><ChartNoAxesCombined/></span>FinEdge</div><div className="login-icon"><ShieldCheck/></div><h2>{signup?'Create your account':'Welcome back'}</h2><p className="muted">{signup?'Start building better money habits today.':'Sign in to continue to your financial dashboard.'}</p><form onSubmit={submit} className="form">{signup&&<label>Full name<input required autoComplete="name" placeholder="Your name" value={name} onChange={e=>setName(e.target.value)}/></label>}<label>Email address<input required type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input required type="password" minLength={signup?8:undefined} autoComplete={signup?'new-password':'current-password'} placeholder={signup?'At least 8 characters':'Your password'} value={password} onChange={e=>setPassword(e.target.value)}/></label>{error&&<p role="alert" className="error">{error}</p>}<button disabled={busy} className="btn primary full">{busy?'Please wait…':signup?'Create account':'Sign in'} <ArrowRight size={17}/></button></form><p className="switch">{signup?'Already have an account?':'New to FinEdge?'} <Link to={signup?'/login':'/register'}>{signup?'Sign in':'Create an account'}</Link></p></div></main></div>;
}
