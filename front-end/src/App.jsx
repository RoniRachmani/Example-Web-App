import { lazy } from 'react';
import {
  createBrowserRouter,
  RouterProvider,
} from 'react-router-dom'
import './App.css'
import HomePage from './pages/HomePage'
import ArticlePage, { loader as articleLoader } from './pages/ArticlePage';
import Layout from './Layout';
import { loadArticleStats } from './articleStats';

const AboutPage = lazy(() => import('./pages/AboutPage'));
const ArticlesListPage = lazy(() => import('./pages/ArticlesListPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const CreateAccountPage = lazy(() => import('./pages/CreateAccountPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));

const articleStatsLoader = () => ({ statsPromise: loadArticleStats() });

const routes = [{
  path: '/',
  element: <Layout />,
  hydrateFallbackElement: <Layout><p role='status'>Loading Blogify…</p></Layout>,
  // Inside the layout, so a broken link still has the nav bar to leave by
  errorElement: <Layout><NotFoundPage /></Layout>,
  children: [{
    path: '/',
    element: <HomePage />,
    loader: articleStatsLoader,
  }, {
    path: '/about',
    element: <AboutPage />
  }, {
    path: '/articles',
    element: <ArticlesListPage />,
    loader: articleStatsLoader,
  }, {
    path: '/articles/:name', // -> /articles/learn-react
    element: <ArticlePage />,
    loader: articleLoader,
  }, {
    path: '/login',
    element: <LoginPage />,
  }, {
    path: '/create-account',
    element: <CreateAccountPage />
  }, {
    path: '/reset-password',
    element: <ResetPasswordPage />,
  }, {
    path: '/profile',
    element: <ProfilePage />,
  }]
}]

const router = createBrowserRouter(routes);

function App() {
  return (
    <>
    <RouterProvider router={router} />
    </>
  );
}

export default App
