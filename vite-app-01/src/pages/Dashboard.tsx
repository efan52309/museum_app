import { Link } from 'react-router-dom'
import { useState } from 'react'
import { useAuthStore } from '../store/authStore'
import { useMuseumStore } from '../store/museumStore'

export default function Dashboard() {
	const user = useAuthStore((s) => s.user)
	const addMuseum = useMuseumStore((s) => s.addMuseum)
	const getMuseumsByOwner = useMuseumStore((s) => s.getMuseumsByOwner)
	const [name, setName] = useState('')
	const museums = user ? getMuseumsByOwner(user.id) : []
	return (
		<div style={{ display: 'grid', gridTemplateRows: 'auto auto 1fr', gap: 8, padding: '0 48px', maxWidth: '100%', width: '100%', height: '100%', touchAction: 'manipulation', WebkitOverflowScrolling: 'touch', overscrollBehavior: 'contain' }}>
			<h1 style={{ margin: '0 0 2px 0' }}>Museum Dashboard</h1>
			{user && <p style={{ margin: '0 0 2px 0' }}>Welcome, {user.name} ({user.email})</p>}
			<p style={{ margin: '0 0 8px 0' }}>Start by creating a museum, then add exhibitions.</p>

			<form
				onSubmit={(e) => {
					e.preventDefault()
					if (!user || !name.trim()) return
					addMuseum(user.id, name.trim())
					setName('')
				}}
				style={{ display: 'flex', gap: 8, gridColumn: '1 / -1' }}
			>
				<input
					placeholder="New museum name"
					value={name}
					onChange={(e) => setName(e.target.value)}
				/>
				<button type="submit" disabled={!user || !name.trim()}>Add Museum</button>
			</form>

			<div style={{ display: 'grid', gap: 8, overflow: 'auto', gridColumn: '1 / -1' }}>
				<h2 style={{ fontSize: '2em', color: '#D9923B', margin: 0, position: 'sticky', top: 0, padding: '8px 0', background: '#F3E8D0', zIndex: 1 }}>Your Museums</h2>
				{museums.length === 0 ? (
					<p>No museums yet. Create one above.</p>
				) : (
					museums.map((m) => (
						<div key={m.id} style={{ 
							background: 'linear-gradient(135deg, #F3E8D0 0%, #ffffff 100%)', 
							padding: '20px 24px', 
							borderRadius: 12, 
							border: '2px solid #D9923B',
							boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
							transition: 'transform 0.2s, box-shadow 0.2s'
						}}>
							<Link 
								to={`/museums/${m.id}`} 
								style={{ 
									fontSize: '1.5em', 
									fontWeight: 600, 
									color: '#0C0E3A',
									textDecoration: 'none',
									display: 'block'
								}}
							>
								{m.name}
							</Link>
						</div>
					))
				)}
			</div>
		</div>
	)
}
