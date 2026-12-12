import {describe,it,expect} from 'vitest';
import {money,monthLabel,dateLabel} from './format';
describe('display formatting',()=>{
  it('honors selected currency without converting numeric values',()=>{
    expect(money(1200,'INR')).toContain('₹');
    expect(money(1200,'USD')).toContain('$');
  });
  it('formats calendar months and dates without timezone drift',()=>{
    expect(monthLabel('2026-12')).toBe('Dec 2026');
    expect(dateLabel('2026-12-01')).toContain('Dec');
  });
});
