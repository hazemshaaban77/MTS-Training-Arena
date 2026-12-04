import test from 'node:test';
import assert from 'node:assert/strict';
import {formatAnswer,questionAnswers,questionAnswersCsv} from '../lib/report-answers';
const report={code:'123456',players:[{id:'p1',name:'Ali',employee_id:'E1',approval:'approved'},{id:'p2',name:'Sara',employee_id:'E2',approval:'approved'}],
 activities:[{type:'Multiple Choice',prompt:'Q1?',options:['A','B','C'],correct:1},{type:'Order It',prompt:'Order',items:['x','y','z'],order:[2,0,1]},{type:'Fill Blank',prompt:'Fill',accepted:['ACI']}],
 answers:[{round:0,player:'p1',answer:'1',points:1000,correct:1},{round:0,player:'p2',answer:'0',points:0,correct:0},{round:1,player:'p1',answer:'[2,0,1]',points:1000,correct:1},{round:2,player:'p2',answer:'"=cmd"',points:0,correct:0}],
 anonymous:[],events:[]};
test('formats answers by type',()=>{
 assert.equal(formatAnswer(report.activities[0],'1'),'B');
 assert.equal(formatAnswer(report.activities[1],'[2,0,1]'),'z > x > y');
 assert.equal(formatAnswer(report.activities[2],'"hello"'),'hello');
});
test('every question lists every participant answer',()=>{
 const q=questionAnswers(report);
 assert.equal(q.length,3);assert.deepEqual(q[0].rows.map(r=>r.name+':'+r.text),['Ali:B','Sara:A']);
 assert.equal(q[0].correctText,'B');assert.deepEqual(q[1].noAnswerNames,['Sara']);
});
test('csv neutralises formulas',()=>{
 const csv=questionAnswersCsv(report);assert.match(csv,/"'=cmd"/);assert.equal(csv.split('\r\n').length,5);
});
