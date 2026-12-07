/* Sudoku engine | self-contained, offline, with unique-solution generation (2-9). */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const BLOCKS = {2:[1,2],3:[1,3],4:[2,2],5:[1,5],6:[2,3],7:[1,7],8:[2,4],9:[3,3]};
  const DIFFICULTY = {easy:'入門',medium:'一般',hard:'挑戰'};
  const state = {size:4,difficulty:'easy',solution:[],givens:[],values:[],selected:-1,showErrors:false,highlight:-1};
  let callbacks = {onInput() {}, onSolved() {}};
  const randomInt = max => Math.floor(Math.random()*max);
  function shuffle(arr) {for (let i=arr.length-1;i>0;i--){const j=randomInt(i+1);[arr[i],arr[j]]=[arr[j],arr[i]];}return arr;}
  function boxIndex(r,c,n,bh,bw) {return Math.floor(r/bh)*(n/bw)+Math.floor(c/bw);}
  function solvedGrid(n) {
    const [bh,bw]=BLOCKS[n];
    const symbols=shuffle(Array.from({length:n},(_,i)=>i+1));
    let rows=[],cols=[];
    if (bh===1) { rows=shuffle(Array.from({length:n},(_,i)=>i)); }
    else {
      const bands=shuffle(Array.from({length:n/bh},(_,i)=>i));
      rows=bands.flatMap(b=>shuffle(Array.from({length:bh},(_,j)=>b*bh+j)));
    }
    if (bw===n) {cols=shuffle(Array.from({length:n},(_,i)=>i));}
    else {
      const stacks=shuffle(Array.from({length:n/bw},(_,i)=>i));
      cols=stacks.flatMap(b=>shuffle(Array.from({length:bw},(_,j)=>b*bw+j)));
    }
    return rows.flatMap(r=>cols.map(c=>symbols[(r*bw+Math.floor(r/bh)+c)%n]));
  }
  // Bit-mask MRV solver: stops as soon as a second solution is found.
  function countSolutions(puzzle,n,stopAt=2) {
    const [bh,bw]=BLOCKS[n], all=(1<<n)-1;
    const rows=new Int16Array(n),cols=new Int16Array(n),boxes=new Int16Array(n);
    const empties=[];
    for(let i=0;i<puzzle.length;i++) {
      const v=puzzle[i],r=Math.floor(i/n),c=i%n,b=boxIndex(r,c,n,bh,bw);
      if (!v) {empties.push(i);continue;}
      const bit=1<<(v-1);
      if ((rows[r]|cols[c]|boxes[b])&bit) return 0;
      rows[r]|=bit; cols[c]|=bit; boxes[b]|=bit;
    }
    let found=0;
    function dfs() {
      if (!empties.length) {found++;return;}
      let best=-1,bestMask=0,bestCount=10;
      for(let j=0;j<empties.length;j++) {
        const i=empties[j],r=Math.floor(i/n),c=i%n,b=boxIndex(r,c,n,bh,bw);
        const mask=all&~(rows[r]|cols[c]|boxes[b]);
        if (!mask) return;
        let bitCount=0,rem=mask;
        while(rem){rem&=rem-1;bitCount++;}
        if (bitCount<bestCount) {bestCount=bitCount;best=j;bestMask=mask;if(bitCount===1)break;}
      }
      const last=empties.length-1;
      [empties[best],empties[last]]=[empties[last],empties[best]];
      const i=empties.pop(),r=Math.floor(i/n),c=i%n,b=boxIndex(r,c,n,bh,bw);
      let mask=bestMask;
      while(mask&&found<stopAt) {
        const bit=mask&-mask;mask-=bit;
        rows[r]|=bit;cols[c]|=bit;boxes[b]|=bit;
        dfs();
        rows[r]^=bit;cols[c]^=bit;boxes[b]^=bit;
      }
      empties.push(i);
      [empties[best],empties[last]]=[empties[last],empties[best]];
    }
    dfs();return found;
  }
  function createPuzzle(n,difficulty) {
    const solution=solvedGrid(n),board=solution.slice();
    // Suggested clues, not a standardized cognitive difficulty score.
    const ratios={easy:.66,medium:.54,hard:.43};
    const minClues=Math.max(n===2?2:n,Math.round(n*n*ratios[difficulty]));
    const indices=shuffle(Array.from({length:n*n},(_,i)=>i));
    const deadline=Date.now()+1000;
    let clues=n*n;
    for(const i of indices) {
      if(clues<=minClues||Date.now()>deadline)break;
      const old=board[i];board[i]=0;
      if(countSolutions(board,n,2)===1)clues--;
      else board[i]=old;
    }
    // For small Latin squares, randomize relative visual density if a puzzle is nearly full.
    return {solution,board,clues};
  }
  function getStats() {
    const blanks=state.givens.filter(x=>x===0).length;
    let filled=0,correct=0;
    for(let i=0;i<state.values.length;i++)if(state.givens[i]===0&&state.values[i]!==0){filled++;if(state.values[i]===state.solution[i])correct++;}
    return {filled,correct,total:blanks,complete:blanks>0&&correct===blanks};
  }
  function describeRules() {
    const n=state.size,[bh,bw]=BLOCKS[n];
    return bh===1?`行列版：在每一列、每一欄中，數字 1～${n} 都要各出現一次。這個尺寸沒有額外宮格規則。`:`標準宮格版：每列、每欄及每個 ${bh}×${bw} 宮格，數字 1～${n} 都要各出現一次。`;
  }
  function render() {
    const n=state.size,[bh,bw]=BLOCKS[n],board=$('sudokuBoard');
    board.innerHTML='';board.style.gridTemplateColumns=`repeat(${n}, minmax(0, 1fr))`;
    board.dataset.size=String(n);
    for(let i=0;i<n*n;i++) {
      const r=Math.floor(i/n),c=i%n,value=state.values[i],fixed=state.givens[i]!==0;
      const b=document.createElement('button');b.type='button';b.className='sdk-cell';b.dataset.index=String(i);
      if(fixed)b.classList.add('sdk-given');
      if(!fixed&&value)b.classList.add('sdk-entered');
      if(bh>1&&r%bh===0&&r!==0)b.classList.add('sdk-border-top');
      if(bw<n&&c%bw===0&&c!==0)b.classList.add('sdk-border-left');
      if(i===state.selected)b.classList.add('sdk-selected');
      if(state.selected>=0){
        const sr=Math.floor(state.selected/n),sc=state.selected%n;
        if(i!==state.selected&&(r===sr||c===sc||boxIndex(r,c,n,bh,bw)===boxIndex(sr,sc,n,bh,bw)))b.classList.add('sdk-peer');
      }
      if(state.selected>=0&&i!==state.selected&&value!==0&&value===state.values[state.selected])b.classList.add('sdk-same');
      if(state.showErrors&&value!==0&&!fixed&&value!==state.solution[i])b.classList.add('sdk-error');
      if(i===state.highlight)b.classList.add('sdk-hint');
      // Highlight actual row/column/region conflicts without revealing hidden solution.
      if(value!==0&&!fixed) {
        const conflict=state.values.some((other,j)=>j!==i&&other===value&&(Math.floor(j/n)===r||j%n===c||(bh>1&&boxIndex(Math.floor(j/n),j%n,n,bh,bw)===boxIndex(r,c,n,bh,bw))));
        if(conflict)b.classList.add('sdk-conflict');
      }
      b.textContent=value?String(value):'';
      b.setAttribute('aria-label',`第 ${r+1} 列、第 ${c+1} 欄，${fixed?'題目數字 '+value:value?'填入 '+value:'空白'}${i===state.selected?'，目前選取':''}`);
      b.setAttribute('aria-pressed',String(i===state.selected));
      board.appendChild(b);
    }
    const pad=$('sudokuPad');pad.innerHTML='';
    for(let v=1;v<=n;v++){
      const button=document.createElement('button');button.type='button';button.className='sdk-number';button.textContent=String(v);
      button.setAttribute('aria-label',`填入數字 ${v}`);button.addEventListener('click',()=>put(v));pad.appendChild(button);
    }
    const erase=document.createElement('button');erase.type='button';erase.className='sdk-number sdk-erase';erase.textContent='⌫ 清除';erase.addEventListener('click',()=>put(0));pad.appendChild(erase);
    $('sudokuRules').textContent=describeRules();
    $('sudokuClues').textContent=`已給 ${state.givens.filter(Boolean).length} 格提示數字 · 待填 ${getStats().total} 格`;
    $('sudokuRuleBadge').textContent=bh===1?'行列數獨':'宮格數獨';
  }
  function select(i) {if(i<0||i>=state.values.length)return;state.selected=i;state.highlight=-1;state.showErrors=false;render();}
  function put(num) {
    const i=state.selected;
    if(i<0){$('sudokuMessage').textContent='先點選題目中的空白格，再選擇數字。';return;}
    if(state.givens[i]!==0){$('sudokuMessage').textContent='灰底數字是題目線索，不能修改。請先點選空白格。';return;}
    if(state.values[i]===num)return;
    state.values[i]=num;state.showErrors=false;state.highlight=-1;
    $('sudokuMessage').textContent='已填入數字。可以檢查同行、同列是否重複。';
    render();callbacks.onInput();
    if(getStats().complete)callbacks.onSolved();
  }
  function newGame(n,difficulty) {
    state.size=n;state.difficulty=difficulty;
    const {solution,board}=createPuzzle(n,difficulty);
    state.solution=solution;state.givens=board;state.values=board.slice();
    state.selected=board.findIndex(v=>v===0);state.showErrors=false;state.highlight=-1;
    render();
    $('sudokuMessage').textContent=`${DIFFICULTY[difficulty]}難度：先找出缺少的數字，再逐格填寫。`;
    return getStats();
  }
  function restart() {state.values=state.givens.slice();state.selected=state.givens.findIndex(x=>x===0);state.showErrors=false;state.highlight=-1;render();$('sudokuMessage').textContent='作答已清空，題目線索保留。';}
  function hint() {
    let i=state.selected;
    if(i<0||state.givens[i]!==0||state.values[i]===state.solution[i])i=state.values.findIndex((v,j)=>state.givens[j]===0&&v!==state.solution[j]);
    if(i<0)return false;
    state.selected=i;state.values[i]=state.solution[i];state.highlight=i;state.showErrors=false;
    render();$('sudokuMessage').textContent=`提示：第 ${Math.floor(i/state.size)+1} 列、第 ${i%state.size+1} 欄填入 ${state.solution[i]}。`;
    callbacks.onInput();if(getStats().complete)callbacks.onSolved();return true;
  }
  function check() {
    state.showErrors=true;render();
    const wrong=state.values.filter((v,i)=>state.givens[i]===0&&v&&v!==state.solution[i]).length;
    const {filled,total,complete}=getStats();
    $('sudokuMessage').textContent=complete?'全部填對！':wrong?`目前有 ${wrong} 格需要修正；紅框顯示位置。`:`目前已填的 ${filled} 格都正確，還有 ${total-filled} 格待完成。`;
    return {wrong,filled,total,complete};
  }
  function init(opts) {
    callbacks=opts;
    $('sudokuBoard').addEventListener('click',e=>{const b=e.target.closest('button.sdk-cell');if(b)select(Number(b.dataset.index));});
    document.addEventListener('keydown',e=>{
      if($('sudokuPanel').classList.contains('hidden')||e.target.closest('input,select,textarea'))return;
      const n=state.size;
      if(/^[1-9]$/.test(e.key)) {const v=Number(e.key);if(v<=n){put(v);e.preventDefault();}return;}
      if(e.key==='Backspace'||e.key==='Delete'||e.key==='0'){put(0);e.preventDefault();return;}
      const shifts={ArrowUp:-n,ArrowDown:n,ArrowLeft:-1,ArrowRight:1};
      if(Object.hasOwn(shifts,e.key)){
        let next=state.selected;
        if(next<0)next=0;
        else if(e.key==='ArrowLeft'&&next%n===0)return;
        else if(e.key==='ArrowRight'&&next%n===n-1)return;
        else next=Math.max(0,Math.min(n*n-1,next+shifts[e.key]));
        select(next);$('sudokuBoard').children[next]?.focus();e.preventDefault();
      }
    });
  }
  // For regression tests and human-readable debugging.
  window.SudokuGame={init,newGame,restart,hint,check,getStats,describeRules,test:{countSolutions,solvedGrid,createPuzzle}};
})();
