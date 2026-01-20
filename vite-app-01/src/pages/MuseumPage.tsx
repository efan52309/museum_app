import { Link, useParams } from 'react-router-dom'
import { useState } from 'react'
import { useMuseumStore } from '../store/museumStore'

export default function MuseumPage() {
	const { museumId } = useParams()
	const getMuseumById = useMuseumStore((s) => s.getMuseumById)
	const addExhibition = useMuseumStore((s) => s.addExhibition)
	const museum = museumId ? getMuseumById(museumId) : undefined
	const [name, setName] = useState('')

	if (!museum) {
		return (
			<div style={{ display: 'grid', gap: 2 }}>
				<h1>Museum not found</h1>
				<div style={{ display: 'flex', justifyContent: 'center' }}>
					<Link to="/" style={{ padding: '10px 20px', fontSize: '16px', background: '#406C5E', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 600, textDecoration: 'none', display: 'inline-block' }}>Back to Dashboard</Link>
				</div>
			</div>
		)
	}

	return (
			<div style={{ display: 'grid', gridTemplateRows: 'auto auto 1fr auto', gap: 0, padding: '16px 48px', maxWidth: '100%', width: '100%', height: '100%', touchAction: 'manipulation', WebkitOverflowScrolling: 'touch', overscrollBehavior: 'contain', textAlign: 'center' }}>
				<h1 style={{ margin: '8px 0 16px 0', fontSize: '2em', lineHeight: 1.1 }}>{museum.name}</h1>
		<div style={{ display: 'grid', gap: 4, marginTop: 0, overflow: 'auto' }}>
				{museum.exhibitions.length === 0 ? (
					<p>No exhibitions yet.</p>
				) : (
					museum.exhibitions.map((e) => (
						<div key={e.id} style={{ 
							background: 'linear-gradient(135deg, #F3E8D0 0%, #ffffff 100%)', 
					padding: '4px', 
					borderRadius: 12, 
					border: '2px solid #D9923B',
					boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
					transition: 'transform 0.2s, box-shadow 0.2s',
					display: 'flex',
					flexDirection: 'column',
					gap: 4,
					justifyContent: 'center'
					}}>
						<div>
							<h3 style={{ margin: '0 0 4px 0', fontSize: '1.3em', fontWeight: 600, color: '#0C0E3A' }}>
								{e.name}
							</h3>
							<span style={{ color: '#7A4F2E', fontSize: '0.95em', fontWeight: 500 }}>Artifacts: {e.artifacts.length}</span>
						</div>
						<div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
								<Link 
									to={`/exhibitions/${e.id}?view=true`}
									style={{ 
										padding: '8px 12px', 
										fontSize: '16px', 
										background: '#406C5E', 
										color: 'white', 
										border: 'none', 
										borderRadius: 6, 
										cursor: 'pointer', 
										fontWeight: 600, 
										textDecoration: 'none',
										display: 'inline-block'
									}}
								>
									View
								</Link>
								<Link 
									to={`/exhibitions/${e.id}`}
									style={{ 
										padding: '8px 12px', 
										fontSize: '16px', 
										background: '#D9923B', 
										color: 'white', 
										border: 'none', 
										borderRadius: 6, 
										cursor: 'pointer', 
										fontWeight: 600, 
										textDecoration: 'none',
										display: 'inline-block'
									}}
								>
									Edit
								</Link>
							</div>
						</div>
					))
				)}
			</div>

			<form
				onSubmit={(e) => {
					e.preventDefault()
					if (!name.trim()) return
					addExhibition(museum.id, name.trim())
					setName('')
				}}
				style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap', justifyContent: 'center' }}
			>
				<input
					placeholder="New exhibition name"
					value={name}
					onChange={(e) => setName(e.target.value)}
				style={{ flex: 1, minWidth: '200px', padding: '8px', borderRadius: 6, border: '2px solid #F3E8D0', fontSize: '16px' }}
				/>
				<button 
					type="submit" 
					disabled={!name.trim()}
					style={{ 
						padding: '8px 16px', 
						fontSize: '16px', 
						background: '#406C5E', 
						color: 'white', 
						border: 'none', 
						borderRadius: 6, 
						cursor: name.trim() ? 'pointer' : 'not-allowed',
						fontWeight: 600,
						opacity: name.trim() ? 1 : 0.6
					}}
				>
					Add Exhibition
				</button>
			</form>
		</div>
	)
}
