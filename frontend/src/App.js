import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Variedades from "./pages/Variedades";
import Ventas from "./pages/Ventas";
import Gastos from "./pages/Gastos";
import Categorias from "./pages/Categorias";
import Historial from "./pages/Historial";

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/ventas" element={<Ventas />} />
            <Route path="/gastos" element={<Gastos />} />
            <Route path="/historial" element={<Historial />} />
            <Route path="/variedades" element={<Variedades />} />
            <Route path="/categorias" element={<Categorias />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
