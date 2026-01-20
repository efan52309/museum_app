import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'

export default function Login() {
	const [email, setEmail] = useState('')
	const [password, setPassword] = useState('')
	const navigate = useNavigate()
	const login = useAuthStore((s) => s.login)

	const onSubmit = (e: React.FormEvent) => {
		e.preventDefault()
		login(email, password)
		navigate('/')
	}

	return (
		<form onSubmit={onSubmit} style={{ display: 'grid', gap: 12, maxWidth: 360 }}>
			<h1>Login</h1>
			<label>
				Email
				<input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
			</label>
			<label>
				Password
				<input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required />
			</label>
			<button type="submit">Login</button>
		</form>
	)
}
