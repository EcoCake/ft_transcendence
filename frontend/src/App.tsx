import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from './routes/AppRoutes';
import { AuthProvider } from './components/auth/AuthProvider';
import { SocketProvider } from './components/realtime/SocketProvider';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        {/* inside AuthProvider because it needs to know who is logged in */}
        <SocketProvider>
          <AppRoutes />
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
