import { Suspense,lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';
// import Home from './pages/Home.jsx';
// import Users from './pages/Users.jsx';
// import UserDetail from './pages/UserDetail.jsx';
// import Login from './pages/Login.jsx';
// import NotFound from './pages/NotFound.jsx';

const Home = lazy(()=> import("./pages/Home.jsx"));
const Users= lazy(()=> import("./pages/Users.jsx"));
const UserDetail= lazy(()=> import("./pages/UserDetail.jsx"));
const Login= lazy(()=> import("./pages/Login.jsx"));
const NotFound= lazy(()=> import("./pages/NotFound.jsx"));

import Profile from './pages/Profile.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Loading from './components/Loading.jsx';


export default function App() {

  return (
      <Suspense fallback={<Loading/>}>
    <Routes>
    
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="users" element={<Users />} />
        <Route path="users/:id" element={<UserDetail />} />
        <Route path="login" element={<Login />} />
        <Route
          path="profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
      
    </Routes>
    </Suspense>
  );
}