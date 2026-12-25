import { createBrowserRouter, RouterProvider } from 'react-router';

import Admin from './admin';

// This kind of router can stop someone from leaving a page with unsaved changes.
const router = createBrowserRouter([{ path: '/admin/*', element: <Admin /> }]);

export function AdminApp() {
  return <RouterProvider router={router} />;
}
