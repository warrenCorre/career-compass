import { Route, Routes } from 'react-router';

import { Landing } from './landing';
import { NotFound } from './not-found';
import { Privacy } from './privacy';

/** The public pages. The admin panel starts in main.tsx. */
export function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
