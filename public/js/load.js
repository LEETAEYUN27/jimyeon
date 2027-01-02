// 자료를 받는 곳은 모두 이 파일을 거칩니다. 늦거나, 없거나, 실패하면 화면에 그대로 알립니다.
export const SAY = {
  slow: '응답이 늦어지고 있습니다. 조금만 기다려 주세요.',
  empty: '이번 주 자료에 없습니다.',
  offline: '인터넷이 끊겨 있습니다. 연결되면 다시 눌러 주세요.',
  timeout: '12초를 기다렸지만 응답이 없습니다. 잠시 뒤 다시 눌러 주세요.',
  fail: '자료를 불러오지 못했습니다. 잠시 뒤 다시 눌러 주세요.',
};

// 결과는 { data } 또는 { error, text }. say에는 늦을 때 보여 줄 문장이 들어갑니다.
export async function load(url, say = () => {}) {
  const late = setTimeout(() => say(SAY.slow), 2500);
  const error = (kind) => ({ error: kind, text: SAY[kind] });
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(12000) });
    if (r.status === 404) return error('empty');
    if (!r.ok) return error('fail');
    return { data: await r.json() };
  } catch (e) {
    if (!navigator.onLine) return error('offline');
    return error(e.name === 'TimeoutError' ? 'timeout' : 'fail');
  } finally {
    clearTimeout(late);
  }
}

// 모든 쪽 맨 위의 알림 줄: 인터넷이 끊겼을 때, GenRank.com API에서 새 주를 받지 못해 지난 자료를 보여 줄 때
const bar = document.getElementById('notice');
function notice() {
  const { week } = bar.dataset,
    old = week && Date.now() - Date.parse(`${week}T00:00:00+09:00`) > 11 * 864e5;
  bar.textContent = !navigator.onLine
    ? SAY.offline
    : old
      ? `GenRank.com에서 새 측정을 아직 받지 못해 ${+week.slice(5, 7)}월 ${+week.slice(8)}일 자료를 보여 드립니다.`
      : '';
  bar.hidden = !bar.textContent;
}
if (bar) {
  addEventListener('online', notice);
  addEventListener('offline', notice);
  notice();
}
