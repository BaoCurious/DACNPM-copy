import AppRoutes from "./routes/AppRoutes.jsx";
import AuthProvider from "./context/AuthContext.jsx";
import "./styles/auth.css";

export default function App() {
  return <AuthProvider><AppRoutes /></AuthProvider>;
}
