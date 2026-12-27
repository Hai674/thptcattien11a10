import React, { useCallback, useEffect, useRef } from 'react';
import dogCallHtml from './DogCallGame.html?raw';
import { StudentCandidate } from '@/data/classDefaultStudents';

interface DogCallGameProps {
  candidates: StudentCandidate[];
  excludeCalled: boolean;
  onSelectWinner: (winner: StudentCandidate) => void;
}

const resultHook =
  "phase='result';$('nm').textContent=target.n;$('res').classList.add('on');";

const bridge = `
<style>.ctl{display:none!important}</style>
<script>
window.addEventListener('message', event => {
  if (event.source !== parent) return;
  if (event.data?.type === 'dog-call-sync') {
    ta.value = event.data.names.join('\\n');
    window.__classStudentIds = event.data.ids;
    $('rm').checked = event.data.excludeCalled;
    if (phase === 'idle') layout();
    $('go').disabled = names().length < 2;
  }
  if (event.data?.type === 'dog-call-restart') {
    $('res').classList.remove('on');
    phase = 'idle';
    dog.x = dog.bx;
    dog.y = 528;
    ta.disabled = false;
    $('go').disabled = false;
    layout();
    if (names().length > 1) start();
  }
});
$('nx').addEventListener('click', event => {
  event.preventDefault();
  event.stopImmediatePropagation();
  parent.postMessage({type:'dog-call-next'}, '*');
}, true);
window.parent.postMessage({type:'dog-call-ready'}, '*');
</script>
`;

const sourceDoc = dogCallHtml
  .replace(
    '<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;800&display=swap" rel="stylesheet">',
    ''
  )
  .replace(
    resultHook,
    `${resultHook}parent.postMessage({type:'dog-call-selected',id:window.__classStudentIds[target.i]},'*');`
  )
  .replace('</body>', `${bridge}</body>`);

export const DogCallGame: React.FC<DogCallGameProps> = ({
  candidates,
  excludeCalled,
  onSelectWinner,
}) => {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const candidatesRef = useRef(candidates);
  const onSelectWinnerRef = useRef(onSelectWinner);

  useEffect(() => {
    candidatesRef.current = candidates;
    frameRef.current?.contentWindow?.postMessage(
      {
        type: 'dog-call-sync',
        names: candidates.map((student) => student.fullName),
        ids: candidates.map((student) => student.id),
        excludeCalled,
      },
      '*'
    );
  }, [candidates, excludeCalled]);

  useEffect(() => {
    onSelectWinnerRef.current = onSelectWinner;
  }, [onSelectWinner]);

  const handleMessage = useCallback((event: MessageEvent) => {
    if (event.source !== frameRef.current?.contentWindow) return;
    const data = event.data as { type?: string; id?: string } | null;
    if (data?.type === 'dog-call-selected' && typeof data.id === 'string') {
      const winner = candidatesRef.current.find((student) => student.id === data.id);
      if (winner) onSelectWinnerRef.current(winner);
    } else if (data?.type === 'dog-call-next') {
      const frame = frameRef.current?.contentWindow;
      if (!frame) return;
      frame.postMessage(
        {
          type: 'dog-call-sync',
          names: candidatesRef.current.map((student) => student.fullName),
          ids: candidatesRef.current.map((student) => student.id),
          excludeCalled,
        },
        '*'
      );
      frame.postMessage({ type: 'dog-call-restart' }, '*');
    }
  }, [excludeCalled]);

  useEffect(() => {
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [handleMessage]);

  const syncOnLoad = useCallback(() => {
    frameRef.current?.contentWindow?.postMessage(
      {
        type: 'dog-call-sync',
        names: candidatesRef.current.map((student) => student.fullName),
        ids: candidatesRef.current.map((student) => student.id),
        excludeCalled,
      },
      '*'
    );
  }, [excludeCalled]);

  return (
    <iframe
      ref={frameRef}
      title="Trò chơi Gọi lên bảng: chú chó chọn ngẫu nhiên một học sinh"
      srcDoc={sourceDoc}
      sandbox="allow-scripts"
      onLoad={syncOnLoad}
      className="h-[min(74vh,640px)] min-h-[420px] w-full rounded-2xl border-0 bg-[#fff3cf]"
    />
  );
};

export default DogCallGame;
