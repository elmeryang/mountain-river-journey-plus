import { statSync } from 'node:fs';
import { questions } from '../../src/game/quiz';
import { quizScript } from '../../src/audio/quiz';

it('packs every prompt, A/B/C and all three choices into one 64 kbps file per draw',()=>{
  const files=new Set();
  const letters=new Set();
  for (const row of Object.values(questions).flat()) {
    const [question,...options]=row.split('|');
    const {file,parts}=quizScript({question,options});
    files.add(file);
    letters.add([parts[1].ms,parts[3].ms,parts[5].ms].join());
    expect(parts).toHaveLength(7);
    expect(parts.every(p=>p.ms>150)).toBe(true);
    const length=parts.reduce((ms,p)=>ms+p.ms,0);
    const bytes=statSync('public/quiz/'+file+'.mp3').size;
    expect(Math.abs(bytes-length*8)).toBeLessThan(1500);
  }
  expect(files.size).toBe(560);
  expect(letters.size).toBe(1);
});
