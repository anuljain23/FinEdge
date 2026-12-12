import {useState} from 'react';
import {useMutation,useQueryClient} from '@tanstack/react-query';
import {CircleUserRound,Coins,ShieldCheck} from 'lucide-react';
import {api} from '../lib/api';
import {useAuth} from '../auth/AuthContext';
import {Card,PageHeader} from '../components/UI';
const currencies=['INR','USD','EUR','GBP','AED','CAD','AUD','JPY','SGD'];
export default function Settings(){
  const {user,setUser}=useAuth(),client=useQueryClient();
  const [currency,setCurrency]=useState(user?.preferences.currency||'INR'),[saved,setSaved]=useState(false);
  const mutation=useMutation({mutationFn:api.preferences,onSuccess:async({data})=>{setUser(data);setSaved(true);await client.invalidateQueries();}});
  function submit(e){e.preventDefault();setSaved(false);mutation.mutate(currency);}
  return <><PageHeader eyebrow="MAKE IT YOURS" title="Settings" description="Manage your profile and how you view your finances."/><div className="settings"><Card title="Profile" description="Your FinEdge account details"><div className="profile"><div className="profile-icon"><CircleUserRound size={31}/></div><div><strong>{user.name}</strong><p className="muted">{user.email}</p></div></div><div className="settings-row"><span>Account name</span><strong>{user.name}</strong></div><div className="settings-row"><span>Email address</span><strong>{user.email}</strong></div></Card><Card title="Preferences" description="Choose how amounts are displayed"><form className="form settings-form" onSubmit={submit}><label>Display currency<select value={currency} onChange={e=>{setCurrency(e.target.value);setSaved(false);}}>{!currencies.includes(currency)&&<option value={currency}>{currency}</option>}{currencies.map(c=><option key={c} value={c}>{c}</option>)}</select></label><div className="notice"><Coins size={21}/><span>Currency is a display preference only. Your existing financial amounts are <strong>not converted</strong> when you change it.</span></div>{mutation.error&&<p role="alert" className="error">{mutation.error.message}</p>}{saved&&<p role="status" className="success">Preferences saved successfully.</p>}<button className="btn primary" disabled={mutation.isPending||currency===user.preferences.currency}>{mutation.isPending?'Saving…':'Save preferences'}</button></form></Card><Card title="Security" description="Your data stays tied to your account"><div className="notice security"><ShieldCheck size={24}/><span>Transactions, budgets and analytics use authenticated requests. You only see financial records associated with your account.</span></div></Card></div></>;
}
