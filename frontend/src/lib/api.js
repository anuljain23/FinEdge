const API_BASE=(import.meta.env.VITE_API_BASE_URL||'/api').replace(/\/$/,'');
let token=null;
export const setToken=value=>{token=value;};
export class ApiError extends Error { constructor(message,status){super(message);this.status=status;} }
export async function request(path,{body,...options}={}){
  const headers=new Headers(options.headers);
  headers.set('Accept','application/json');
  if(body!==undefined) headers.set('Content-Type','application/json');
  if(token) headers.set('Authorization',`Bearer ${token}`);
  let response;
  try {response=await fetch(API_BASE+path,{...options,headers,body:body===undefined?undefined:JSON.stringify(body)});}
  catch {throw new ApiError('Cannot reach the API. Check that the backend is running.',0);}
  if(response.status===204) return undefined;
  const payload=await response.json().catch(()=>null);
  if(!response.ok) throw new ApiError(payload?.error?.message||`Request failed (${response.status})`,response.status);
  return payload;
}
export const qs=filters=>{const p=new URLSearchParams();Object.entries(filters||{}).forEach(([key,value])=>{if(value)p.set(key,value);});return p.size?'?'+p.toString():'';};
export const api={
  register:body=>request('/users',{method:'POST',body}),
  login:body=>request('/users/login',{method:'POST',body}),
  me:()=>request('/users/me'),
  preferences:currency=>request('/users/me/preferences',{method:'PATCH',body:{currency}}),
  transactions:filters=>request('/transactions'+qs(filters)),
  transaction:id=>request('/transactions/'+encodeURIComponent(id)),
  createTransaction:body=>request('/transactions',{method:'POST',body}),
  editTransaction:(id,body)=>request('/transactions/'+encodeURIComponent(id),{method:'PATCH',body}),
  deleteTransaction:id=>request('/transactions/'+encodeURIComponent(id),{method:'DELETE'}),
  summary:filters=>request('/summary'+qs(filters)),
  categories:filters=>request('/summary/categories'+qs(filters)),
  trends:filters=>request('/summary/trends'+qs(filters)),
  budgets:()=>request('/budgets'),
  budget:month=>request('/budgets/'+encodeURIComponent(month)),
  createBudget:body=>request('/budgets',{method:'POST',body}),
  editBudget:body=>request('/budgets/'+encodeURIComponent(body.month),{method:'PUT',body})
};
