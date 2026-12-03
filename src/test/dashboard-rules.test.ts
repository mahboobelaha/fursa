import { describe, expect, it } from 'vitest';
import { currentTrainingModule } from '@/lib/dashboard-training';
import { languageDirection, menuIsActive, workerMenu } from '@/lib/dashboard-navigation';
describe('dashboard training position', () => {
  const modules = [{id:'m1',position:1},{id:'m2',position:2},{id:'m3',position:3}];
  it('shows module 2 when module 1 is complete', () => {
    expect(currentTrainingModule(modules,[{id:'m1',complete:true},{id:'m2',complete:false}])?.position).toBe(2);
  });
  it('does not report a completed module when training is done', () => {
    expect(currentTrainingModule(modules,modules.map(m=>({id:m.id,complete:true})))).toBeNull();
  });
});
describe('dashboard navigation and language', () => {
  it('retains five worker sections and puts My Work under Opportunities', () => {
    expect(workerMenu).toHaveLength(5);
    expect(workerMenu.find(item => menuIsActive('/worker/work/assignment',item.matches))?.label).toBe('Opportunities');
    expect(workerMenu.find(item => menuIsActive('/worker/verification',item.matches))?.label).toBe('Skill Passport');
  });
  it('mirrors Dari', () => { expect(languageDirection('fa')).toBe('rtl'); });
  it('mirrors Pashto', () => { expect(languageDirection('ps')).toBe('rtl'); });
  it('keeps English left-to-right', () => { expect(languageDirection('en')).toBe('ltr'); });
});
