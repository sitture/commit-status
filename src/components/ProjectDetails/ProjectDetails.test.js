import React from 'react';
import ReactDOM from 'react-dom';
import { act } from 'react-dom/test-utils';
import axios from 'axios';
import ProjectDetails from './ProjectDetails';

jest.mock('axios', () => ({ get: jest.fn() }));

it('displays each task status, including statuses without target links', async () => {
  const root = document.createElement('div');
  axios.get.mockResolvedValue({ data: { statuses: [
    { id: 1, context: 'lint', state: 'success', target_url: 'https://example.com/run/1' },
    { id: 2, context: 'tests', state: 'pending', target_url: null },
  ] } });
  await act(async () => { ReactDOM.render(<ProjectDetails name="example/project" />, root); });
  expect(axios.get.mock.calls[0][0]).toBe('https://api.github.com/repos/example/project/commits/HEAD/status');
  expect(root.textContent).toContain('lint');
  expect(root.textContent).toContain('success');
  expect(root.textContent).toContain('tests');
  expect(root.textContent).toContain('pending');
  expect(root.querySelectorAll('a')).toHaveLength(1);
  expect(root.querySelector('a').target).toBe('_blank');
  expect(root.querySelector('a').href).toBe('https://example.com/run/1');
  ReactDOM.unmountComponentAtNode(root);
});
