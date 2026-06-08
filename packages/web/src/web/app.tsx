import { Route, Switch } from "wouter";
import { Provider } from "./components/provider";
import { ProtectedRoute } from "./components/protected-route";
import { AgentFeedback, RunableBadge } from "@runablehq/website-runtime";

// Pages
import Index from "./pages/index";
import Login from "./pages/auth/login";
import Register from "./pages/auth/register";
import PatientPortal from "./pages/patient-portal";
import PatientSpace from "./pages/patient-space";

// Dashboard pages
import Dashboard from "./pages/dashboard/index";
import Patients from "./pages/dashboard/patients/index";
import NewPatient from "./pages/dashboard/patients/new";
import PatientDetail from "./pages/dashboard/patients/detail";
import Assessment from "./pages/dashboard/patients/assessment";
import Plan from "./pages/dashboard/patients/plan";
import SessionDetail from "./pages/dashboard/patients/session-detail";
import Exercises from "./pages/dashboard/patients/exercises";
import PatientFinance from "./pages/dashboard/patients/patient-finance";
import Schedule from "./pages/dashboard/schedule";
import Video from "./pages/dashboard/video";
import Finance from "./pages/dashboard/finance";
import Settings from "./pages/dashboard/settings";
import Leads from "./pages/dashboard/leads";

function App() {
  return (
    <Provider>
      <Switch>
        {/* Public */}
        <Route path="/" component={Index} />
        <Route path="/auth/login" component={Login} />
        <Route path="/auth/register" component={Register} />
        <Route path="/login" component={Login} />
        <Route path="/signup" component={Register} />
        <Route path="/patient" component={PatientPortal} />
        <Route path="/meu-espaco" component={PatientSpace} />

        {/* Dashboard (protected) */}
        <Route path="/dashboard">
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        </Route>

        <Route path="/dashboard/patients">
          <ProtectedRoute>
            <Patients />
          </ProtectedRoute>
        </Route>

        <Route path="/dashboard/patients/new">
          <ProtectedRoute>
            <NewPatient />
          </ProtectedRoute>
        </Route>

        <Route path="/dashboard/patients/:id">
          {(params) => (
            <ProtectedRoute>
              <PatientDetail params={params} />
            </ProtectedRoute>
          )}
        </Route>

        <Route path="/dashboard/patients/:id/assessment">
          {(params) => (
            <ProtectedRoute>
              <Assessment params={params} />
            </ProtectedRoute>
          )}
        </Route>

        <Route path="/dashboard/patients/:id/plan">
          {(params) => (
            <ProtectedRoute>
              <Plan />
            </ProtectedRoute>
          )}
        </Route>

        <Route path="/dashboard/patients/:id/exercises">
          {(params) => (
            <ProtectedRoute>
              <Exercises />
            </ProtectedRoute>
          )}
        </Route>

        <Route path="/dashboard/patients/:id/finance">
          {(params) => (
            <ProtectedRoute>
              <PatientFinance />
            </ProtectedRoute>
          )}
        </Route>

        <Route path="/dashboard/sessions/:id">
          {(params) => (
            <ProtectedRoute>
              <SessionDetail />
            </ProtectedRoute>
          )}
        </Route>

        <Route path="/dashboard/leads">
          <ProtectedRoute>
            <Leads />
          </ProtectedRoute>
        </Route>

        <Route path="/dashboard/schedule">
          <ProtectedRoute>
            <Schedule />
          </ProtectedRoute>
        </Route>

        <Route path="/dashboard/video">
          <ProtectedRoute>
            <Video />
          </ProtectedRoute>
        </Route>

        <Route path="/dashboard/finance">
          <ProtectedRoute>
            <Finance />
          </ProtectedRoute>
        </Route>

        <Route path="/dashboard/settings">
          <ProtectedRoute>
            <Settings />
          </ProtectedRoute>
        </Route>

        {/* 404 fallback */}
        <Route>
          <div className="min-h-screen bg-[var(--surface)] flex items-center justify-center text-white">
            <div className="text-center">
              <p className="text-6xl font-black text-[var(--rose-brand)] mb-4">404</p>
              <p className="text-gray-400">Página não encontrada</p>
              <a href="/" className="mt-4 inline-block text-[var(--rose-brand)] hover:underline">Voltar ao início</a>
            </div>
          </div>
        </Route>
      </Switch>

      {import.meta.env.DEV && <AgentFeedback />}
      {<RunableBadge />}
    </Provider>
  );
}

export default App;
