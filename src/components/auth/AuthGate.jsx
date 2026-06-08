import { useState } from 'react'
import AuthLayout from './AuthLayout.jsx'
import Login from './Login.jsx'
import Signup from './Signup.jsx'

export default function AuthGate() {
  const [mode, setMode] = useState('login')

  return (
    <AuthLayout
      title={mode === 'login' ? 'Welcome back' : 'Create your account'}
      subtitle={mode === 'login' ? 'Sign in to continue to your planner' : 'A space to grow, one day at a time'}
    >
      {mode === 'login'
        ? <Login onSwitch={() => setMode('signup')} />
        : <Signup onSwitch={() => setMode('login')} />}
    </AuthLayout>
  )
}
