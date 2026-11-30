/** API クライアント。すべての通信をここに集約します。 */

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      credentials: 'same-origin',
      ...options
    });
  } catch {
    throw new ApiError('サーバーに接続できませんでした。起動しているか確認してください。', 0);
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json().catch(() => null);
  }

  if (!response.ok) {
    throw new ApiError(data?.error || `通信に失敗しました（${response.status}）`, response.status);
  }
  return data;
}

function jsonPost(path, body) {
  return request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
}

export const api = {
  bootstrap() {
    return request('/bootstrap');
  },
  state() {
    return request('/state');
  },
  scan(code) {
    return jsonPost('/scan', { code });
  },
  answerExhibit(id, answer, scanId) {
    return jsonPost(`/exhibits/${encodeURIComponent(id)}/answer`, { answer, scanId });
  },
  answerPlanet(id, answer) {
    return jsonPost(`/planets/${encodeURIComponent(id)}/answer`, { answer });
  },
  checkReaction(id, products) {
    return jsonPost(`/reactions/${encodeURIComponent(id)}/check`, { products });
  },
  answerReaction(id, answer, products) {
    return jsonPost(`/reactions/${encodeURIComponent(id)}/answer`, { answer, products });
  },
  answerProblem(id, step, answer) {
    return jsonPost(`/problems/${encodeURIComponent(id)}/answer`, { step, answer });
  },
  reset() {
    return jsonPost('/reset', {});
  }
};
