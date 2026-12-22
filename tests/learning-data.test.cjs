const fs=require('fs'),vm=require('vm');
vm.runInNewContext(fs.readFileSync('web/learning-data.js','utf8')+String.raw`
const assert=(v,m)=>{if(!v)throw Error(m)};
assert(STUDY_LESSONS.length===12,'Twelve chapters');
assert(new Set(STUDY_LESSONS.map(l=>l.id)).size===STUDY_LESSONS.length,'Unique IDs');
for(const l of STUDY_LESSONS){assert(l.sections.length>=3&&l.terms.length>=4,'Lesson complete: '+l.id);assert(l.quiz.every(q=>q[1].length>=2&&Number.isInteger(q[2])&&q[1][q[2]]&&q[3]),'Question valid: '+l.id);assert(studyById(l.id)===l,'Lesson lookup');}
assert(STUDY_GLOSSARY.length===48&&STUDY_GLOSSARY.every(t=>studyById(t.lesson)&&t.definition),'Glossary valid');
let p=studyNormalize(null);assert(studyStats(p).correct===0&&studyStats(p).total===24,'Empty progress');
let x=STUDY_LESSONS[0];
p=studyNormalize({[x.id]:{read:true,answers:[999,x.quiz[1][2]]},bogus:{read:true}});assert(p[x.id].answers[0]===null&&!p.bogus,'Normalize invalid data');
assert(studyStats(p).read===1&&studyStats(p).correct===1&&studyStats(p).mastered===0,'Partial');
p[x.id].answers[0]=x.quiz[0][2];assert(studyStats(p).mastered===1,'Mastery requires correct answers and reading');
p[x.id].read=false;assert(studyStats(p).mastered===0&&studyStats(p).correct===2,'Read requirement');
for(const l of STUDY_LESSONS)p[l.id]={read:true,answers:l.quiz.map(q=>q[2])};
assert(studyStats(p).mastered===12&&studyStats(p).correct===24,'Full mastery');
assert(studyStats(JSON.parse(JSON.stringify(p))).mastered===12,'Round trip');
console.log('Cours : 12 chapitres, 48 définitions, 24 questions, progression et restauration — PASS');
`,{console});
