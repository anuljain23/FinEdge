import {describe,it,expect,vi,afterEach} from 'vitest';
import {api,setToken,ApiError} from './api';
const originalFetch=globalThis.fetch;
afterEach(()=>{globalThis.fetch=originalFetch;setToken(null);vi.restoreAllMocks();});
describe('FinEdge backend contract',()=>{
  it('sends a JWT and properly encoded filters',async()=>{
    const mock=vi.fn().mockResolvedValue(new Response(JSON.stringify({data:[]}),{status:200}));
    globalThis.fetch=mock;setToken('test-token');
    await api.transactions({month:'2026-12',category:'Food & drinks'});
    expect(mock.mock.calls[0][0]).toContain('category=Food+%26+drinks');
    expect(mock.mock.calls[0][1].headers.get('Authorization')).toBe('Bearer test-token');
  });
  it('updates existing budgets using PUT with month in body',async()=>{
    const mock=vi.fn().mockResolvedValue(new Response(JSON.stringify({data:{}}),{status:200}));
    globalThis.fetch=mock;
    await api.editBudget({month:'2026-12',monthlyGoal:1000,savingsTarget:100});
    expect(mock.mock.calls[0][0]).toContain('/budgets/2026-12');
    expect(mock.mock.calls[0][1].method).toBe('PUT');
    expect(JSON.parse(mock.mock.calls[0][1].body).monthlyGoal).toBe(1000);
  });
  it('handles empty DELETE response',async()=>{
    globalThis.fetch=vi.fn().mockResolvedValue(new Response(null,{status:204}));
    await expect(api.deleteTransaction('id')).resolves.toBeUndefined();
  });
  it('surfaces server validation errors',async()=>{
    globalThis.fetch=vi.fn().mockResolvedValue(new Response(JSON.stringify({error:{message:'Invalid filter'}}),{status:400}));
    await expect(api.summary()).rejects.toEqual(new ApiError('Invalid filter',400));
  });
});
