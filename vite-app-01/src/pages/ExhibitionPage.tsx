import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useCallback, useMemo, useState, useEffect } from 'react'
import { useMuseumStore } from '../store/museumStore'
import { PhotoCapture } from '../components/Artifact/PhotoCapture'
import { parseCaption, prepareImageForOCR, warmupOCR, binarizeImageForOCR, normalizeOrientation } from '../utils/ocrUtils'

export default function ExhibitionPage() {
	const { exhibitionId } = useParams()
	const [searchParams] = useSearchParams()
	// We need museumId to resolve an exhibition; in a real app you'd include both IDs in the route.
	// For now, scan museums to find the exhibition.
	const museums = useMuseumStore((s) => s.museums)
	const found = museums
		.map((m) => ({ m, e: m.exhibitions.find((e) => e.id === exhibitionId) }))
		.find((pair) => pair.e)
	const museum = found?.m
	const exhibition = found?.e

	if (!exhibition || !museum) {
		return (
			<div style={{ display: 'grid', gap: 12 }}>
				<h1>Exhibition not found</h1>
				<div style={{ display: 'flex', justifyContent: 'center' }}>
					<Link to="/" style={{ padding: '10px 20px', fontSize: '16px', background: '#406C5E', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 600, textDecoration: 'none', display: 'inline-block' }}>Back to Dashboard</Link>
				</div>
			</div>
		)
	}

		const addArtifact = useMuseumStore((s) => s.addArtifact)
	const updateArtifact = useMuseumStore((s) => s.updateArtifact)
	const removeArtifact = useMuseumStore((s) => s.removeArtifact)
	const moveArtifact = useMuseumStore((s) => s.moveArtifact)
	const [activeArtifactId, setActiveArtifactId] = useState<string | null>(null)
	const [editingNotes, setEditingNotes] = useState<{ [key: string]: string }>({})
	const [ocrBusy, setOcrBusy] = useState(false)
	const [ocrError, setOcrError] = useState<string | null>(null)
	const [submitted, setSubmitted] = useState(searchParams.get('view') === 'true')
	const [selectedArtifactId, setSelectedArtifactId] = useState<string | null>(null)

	useMemo(
		() => exhibition.artifacts.find((a) => a.id === activeArtifactId) || null,
		[exhibition.artifacts, activeArtifactId]
	)

	// Warm up OCR worker on mount to avoid first-call latency
	useEffect(() => {
		let mounted = true
		;(async () => {
			try {
				await warmupOCR()
				if (mounted) {
					// OCR warmed up
				}
			} catch {
				// Ignore; will initialize on demand
			}
		})()
		return () => {
			mounted = false
		}
	}, [])

	const cleanText = (text: string) => {
		// Replace 3+ consecutive newlines with just 2 newlines
		return text.replace(/\n{3,}/g, '\n\n').trim()
	}

	const handleCapture = useCallback(
		async ({ type, dataUrl }: { type: 'artifact' | 'caption'; dataUrl: string; blob: Blob }) => {
			if (type === 'artifact') {
				const newId = addArtifact(museum.id, exhibition.id, {
					artifactPhoto: dataUrl,
					captionPhoto: '',
					parsedNotes: '',
				})
				setActiveArtifactId(newId)
			} else {
				const targetId = activeArtifactId || exhibition.artifacts[exhibition.artifacts.length - 1]?.id
				if (!targetId) {
					alert('No artifact selected yet. Capture an artifact photo first.')
					return
				}
				updateArtifact(museum.id, exhibition.id, targetId, { captionPhoto: dataUrl })
				try {
					setOcrBusy(true)
					setOcrError(null)
					  const oriented = await normalizeOrientation(dataUrl)
          const prepared = await prepareImageForOCR(oriented, 1000)
          const binarized = await binarizeImageForOCR(prepared, 170)
          const text = await parseCaption(binarized)
          const cleanedText = cleanText(text)
          updateArtifact(museum.id, exhibition.id, targetId, { parsedNotes: cleanedText })
        } catch (e) {
          console.error(e)
          const msg = e instanceof Error ? e.message : 'Failed to parse caption text'
          setOcrError(msg)
        } finally {
          setOcrBusy(false)
        }
      }
    },
    [addArtifact, updateArtifact, museum.id, exhibition.id, activeArtifactId, exhibition.artifacts]
  )

  const rerunOCR = useCallback(
    async (artifactId: string, captionPhoto: string) => {
      try {
        setOcrBusy(true)
        setOcrError(null)
        const oriented = await normalizeOrientation(captionPhoto)
        const prepared = await prepareImageForOCR(oriented, 1000)
        const binarized = await binarizeImageForOCR(prepared, 170)
        const text = await parseCaption(binarized)
        const cleanedText = cleanText(text)
        updateArtifact(museum.id, exhibition.id, artifactId, { parsedNotes: cleanedText })
      } catch (e) {
        console.error(e)
        const msg = e instanceof Error ? e.message : 'Failed to parse caption text'
        setOcrError(msg)
      } finally {
        setOcrBusy(false)
      }
    },
    [updateArtifact, museum.id, exhibition.id]
  )

	// Find selected artifact for modal
	const selectedArtifact = exhibition.artifacts.find((a) => a.id === selectedArtifactId)

	if (submitted) {
		return (
			<div style={{ padding: '16px 48px', maxWidth: '100%', width: '100%', height: '100%', display: 'grid', gridTemplateRows: 'auto 1fr', gap: 12, touchAction: 'manipulation', WebkitOverflowScrolling: 'touch', overscrollBehavior: 'contain' }}>
				{/* Header */}
				<div style={{ 
					background: 'linear-gradient(135deg, #F3E8D0 0%, #ffffff 100%)', 
					padding: '24px', 
					borderRadius: 12, 
					border: '2px solid #D9923B',
					boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
					textAlign: 'center'
				}}>
					<div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
						<h1 style={{ margin: 0, color: '#0C0E3A', fontSize: '2.2em' }}>Exhibition: {exhibition.name}</h1>
					</div>
					<p style={{ margin: '0 0 12px 0', fontSize: '0.95em', color: '#7A4F2E' }}>Museum: {museum.name}</p>
					<div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
					<Link to={`/museums/${museum.id}`} style={{ padding: '8px 16px', fontSize: '12px', background: '#7A4F2E', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 600, textDecoration: 'none', flex: 1, minWidth: '80px', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Back to Museum</Link>
					<button onClick={() => setSubmitted(false)} style={{ padding: '8px 16px', fontSize: '12px', background: '#D9923B', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 600, flex: 1, minWidth: '80px', textAlign: 'center' }}>Edit Exhibition</button>
					</div>
				</div>

				{/* Grid Gallery */}
				<div style={{
					display: 'grid',
					gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
					gap: 12,
					overflow: 'auto',
					minHeight: 0,
					maxHeight: '100%',
					alignContent: 'start',
					paddingBottom: 4
				}}>
					{exhibition.artifacts.map((a) => (
						<div
							key={a.id}
							onClick={() => setSelectedArtifactId(a.id)}
							style={{
								cursor: 'pointer',
								borderRadius: 8,
								overflow: 'hidden',
								border: '2px solid #F3E8D0',
								transition: 'transform 0.2s, box-shadow 0.2s',
								boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
								height: 220,
								display: 'flex'
							}}
							onMouseEnter={(e) => {
								e.currentTarget.style.transform = 'scale(1.05)'
								e.currentTarget.style.boxShadow = '0 4px 8px rgba(0, 0, 0, 0.2)'
							}}
							onMouseLeave={(e) => {
								e.currentTarget.style.transform = 'scale(1)'
								e.currentTarget.style.boxShadow = '0 2px 4px rgba(0, 0, 0, 0.1)'
							}}
						>
							<img
								src={a.artifactPhoto}
								alt={a.id}
								style={{
									width: '100%',
									height: '100%',
									objectFit: 'cover',
									display: 'block',
									flex: 1
								}}
							/>
						</div>
					))}
				</div>

				{/* Modal for artifact info */}
				{selectedArtifact && (
					<div
						onClick={() => setSelectedArtifactId(null)}
						style={{
							position: 'fixed',
							top: 0,
							left: 0,
							right: 0,
							bottom: 0,
							background: 'rgba(0, 0, 0, 0.7)',
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							zIndex: 1000
						}}
					>
						<div
							onClick={(e) => e.stopPropagation()}
							style={{
								background: 'white',
								borderRadius: 12,
								padding: 24,
								maxWidth: 600,
								maxHeight: '90vh',
								overflowY: 'auto',
								border: '2px solid #D9923B',
								boxShadow: '0 8px 24px rgba(0, 0, 0, 0.2)'
							}}
						>
							<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
								<h2 style={{ margin: 0, color: '#0C0E3A' }}>Artifact Details</h2>
								<button
									onClick={() => setSelectedArtifactId(null)}
									style={{
										background: '#0C0E3A',
										color: 'white',
										border: 'none',
										borderRadius: 6,
										padding: '4px 12px',
										cursor: 'pointer',
										fontWeight: 600,
										fontSize: '16px'
									}}
								>
									✕
								</button>
							</div>

							{selectedArtifact.artifactPhoto && (
								<div style={{ marginBottom: 16 }}>
									<strong style={{ display: 'block', marginBottom: 8, color: '#0C0E3A' }}>Artifact Photo:</strong>
									<img src={selectedArtifact.artifactPhoto} alt="artifact" style={{ width: '100%', borderRadius: 8, border: '2px solid #F3E8D0' }} />
								</div>
							)}

							{selectedArtifact.captionPhoto && (
								<div style={{ marginBottom: 16 }}>
									<strong style={{ display: 'block', marginBottom: 8, color: '#0C0E3A' }}>Caption Photo:</strong>
									<img src={selectedArtifact.captionPhoto} alt="caption" style={{ width: '100%', borderRadius: 8, border: '2px solid #F3E8D0' }} />
								</div>
							)}

							{selectedArtifact.parsedNotes && (
								<div>
									<strong style={{ display: 'block', marginBottom: 8, color: '#0C0E3A' }}>Notes:</strong>
									<p style={{ whiteSpace: 'pre-wrap', color: '#7A4F2E', lineHeight: '1.6', margin: 0 }}>{selectedArtifact.parsedNotes}</p>
								</div>
							)}
						</div>
					</div>
				)}
			</div>
		)
	}

	return (
		<div style={{ padding: '16px 48px', maxWidth: '100%', width: '100%', height: '100%', display: 'grid', gridTemplateRows: 'auto auto 1fr', gap: 8, touchAction: 'manipulation', WebkitOverflowScrolling: 'touch', overscrollBehavior: 'contain' }}>
			<div style={{ 
				background: 'linear-gradient(135deg, #F3E8D0 0%, #ffffff 100%)', 
				padding: '16px', 
				borderRadius: 12, 
				border: '2px solid #D9923B',
				boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
				textAlign: 'center'
			}}>
				<div style={{ display: 'flex', gap: 6, alignItems: 'center', justifyContent: 'center', marginBottom: 8, flexWrap: 'wrap' }}>
					<h1 style={{ margin: 0, color: '#0C0E3A', fontSize: 'clamp(1.2em, 4vw, 1.5em)', flex: '1 1 auto', minWidth: 0 }}>Exhibition: {exhibition.name}</h1>
				</div>
				<p style={{ margin: '0 0 12px 0', fontSize: '0.95em', color: '#7A4F2E' }}>Museum: {museum.name}</p>
				<div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
					<Link to={`/museums/${museum.id}`} style={{ padding: '8px 16px', fontSize: '12px', background: '#7A4F2E', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 600, textDecoration: 'none', flex: 1, minWidth: '80px', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Back to Museum</Link>
					{exhibition.artifacts.length > 0 && (
						<button
							onClick={() => setSubmitted(true)}
							style={{ padding: '8px 16px', fontSize: '12px', background: '#D9923B', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 600, flex: 1, minWidth: '80px', textAlign: 'center' }}
						>
							Submit Exhibition
						</button>
					)}
				</div>
			</div>

			<section style={{ display: 'grid', gap: 12 }}>
				<p>Select "Artifact" to create a new item, then "Caption" to attach and parse notes.</p>
			<PhotoCapture onCapture={handleCapture} />
			{ocrError && <p style={{ color: 'crimson' }}>{ocrError}</p>}
		</section>

		<section style={{ display: 'grid', gap: 12, overflow: 'auto', minHeight: 0 }}>
			<h2 style={{ fontSize: '2em', color: '#D9923B', borderBottom: '3px solid #D9923B', paddingBottom: '8px' }}>Your Artifacts</h2>
			{exhibition.artifacts.length === 0 ? (
					<p style={{ fontSize: '1.1em', color: '#7A4F2E', fontStyle: 'italic' }}>No artifacts yet. Capture an artifact photo above to add one.</p>
				) : (
					exhibition.artifacts.map((a, index) => (
						<div key={a.id} style={{ 
							border: '2px solid #F3E8D0', 
							borderRadius: 12, 
							padding: 16, 
							background: 'white',
							boxShadow: '0 2px 4px rgba(0, 0, 0, 0.05)',
							transition: 'box-shadow 0.2s, border-color 0.2s'
						}}>
							{/* Control buttons row */}
							<div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap', alignItems: 'center' }}>
								<button
									onClick={() => setActiveArtifactId(a.id)}
								style={{ padding: '4px 8px', borderRadius: 6, border: `1px solid ${activeArtifactId === a.id ? '#D9923B' : '#F3E8D0'}`, background: activeArtifactId === a.id ? '#F3E8D0' : '#fff', color: activeArtifactId === a.id ? '#D9923B' : '#7A4F2E', fontWeight: activeArtifactId === a.id ? 600 : 400 }}
								>
									{activeArtifactId === a.id ? 'Selected' : 'Select'}
								</button>
								<button
									onClick={() => moveArtifact(museum.id, exhibition.id, a.id, 'up')}
									disabled={index === 0}
									style={{ padding: '4px 8px', borderRadius: 6, background: index === 0 ? '#F3E8D0' : '#7A4F2E', color: 'white', border: 'none', cursor: index === 0 ? 'not-allowed' : 'pointer', fontWeight: 600 }}
								>
									↑
								</button>
								<button
									onClick={() => moveArtifact(museum.id, exhibition.id, a.id, 'down')}
									disabled={index === exhibition.artifacts.length - 1}
									style={{ padding: '4px 8px', borderRadius: 6, background: index === exhibition.artifacts.length - 1 ? '#F3E8D0' : '#7A4F2E', color: 'white', border: 'none', cursor: index === exhibition.artifacts.length - 1 ? 'not-allowed' : 'pointer', fontWeight: 600 }}
								>
									↓
								</button>
								<button
									onClick={() => {
										if (confirm('Delete this artifact?')) {
											removeArtifact(museum.id, exhibition.id, a.id)
											if (activeArtifactId === a.id) setActiveArtifactId(null)
										}
									}}
									style={{ padding: '4px 8px', borderRadius: 6, background: '#0C0E3A', color: 'white', border: 'none', cursor: 'pointer', fontWeight: 600 }}
								>
									Delete
								</button>
							</div>
							
							{/* Photos section */}
							<div style={{ display: 'grid', gap: 12 }}>
								{a.artifactPhoto && (
									<div>
										<strong style={{ color: 'black', display: 'block', marginBottom: 8 }}>Artifact Photo:</strong>
										<img src={a.artifactPhoto} alt="artifact" style={{ width: '100%', maxWidth: 600, height: 'auto', borderRadius: 8, border: '2px solid #F3E8D0' }} />
									</div>
								)}
								{a.captionPhoto && (
									<div>
										<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
											<strong style={{ color: 'black' }}>Caption Photo:</strong>
											<div style={{ display: 'flex', gap: 8 }}>
												<button
													onClick={() => rerunOCR(a.id, a.captionPhoto)}
													disabled={ocrBusy}
												style={{ padding: '4px 8px', borderRadius: 6, background: ocrBusy ? '#F3E8D0' : '#406C5E', color: 'white', border: 'none', cursor: ocrBusy ? 'not-allowed' : 'pointer', fontWeight: 600 }}
												>
													Text Extraction
												</button>
												{a.parsedNotes && (
													<button
														onClick={() => {
															if (confirm('Delete caption photo? (Notes will be kept)')) {
																updateArtifact(museum.id, exhibition.id, a.id, { captionPhoto: '' })
															}
														}}
														style={{ padding: '4px 8px', borderRadius: 6, background: '#0C0E3A', color: 'white', border: 'none', cursor: 'pointer', fontWeight: 600 }}
													>
														Delete Photo
													</button>
												)}
											</div>
										</div>
										<img src={a.captionPhoto} alt="caption" style={{ width: '100%', maxWidth: 600, height: 'auto', borderRadius: 8, border: '2px solid #F3E8D0' }} />
									</div>
								)}
							</div>
							{a.parsedNotes && (
								<div style={{ marginTop: 8 }}>
								<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
									<strong style={{ color: 'black' }}>Notes:</strong>
									{editingNotes[a.id] !== undefined ? (
										<div style={{ display: 'flex', gap: 8 }}>
											<button
												onClick={() => {
													const cleaned = cleanText(editingNotes[a.id])
													updateArtifact(museum.id, exhibition.id, a.id, { parsedNotes: cleaned })
													setEditingNotes((prev) => {
														const next = { ...prev }
														delete next[a.id]
														return next
													})
											}}
											style={{ padding: '4px 12px', borderRadius: 6, background: '#406C5E', color: 'white', border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: 600 }}
										>
											Save
										</button>
										<button
											onClick={() => {
												setEditingNotes((prev) => {
													const next = { ...prev }
													delete next[a.id]
													return next
												})
											}}
											style={{ padding: '4px 12px', borderRadius: 6, background: '#7A4F2E', color: 'white', border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: 600 }}
										>
											Cancel
										</button>
										</div>
									) : (
										<button
											onClick={() => setEditingNotes((prev) => ({ ...prev, [a.id]: a.parsedNotes }))}
											style={{ padding: '4px 12px', borderRadius: 6, background: '#D9923B', color: 'white', border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: 600 }}
										>
											Edit
										</button>
									)}
								</div>
								{editingNotes[a.id] !== undefined ? (
									<textarea
										value={editingNotes[a.id]}
										onChange={(e) => setEditingNotes((prev) => ({ ...prev, [a.id]: e.target.value }))}
										style={{
											width: '100%',
											minHeight: '150px',
											padding: '8px',
											borderRadius: 6,
											border: '2px solid #D9923B',
											fontFamily: 'inherit',
										fontSize: '16px',
											color: 'black',
											resize: 'vertical',
											outline: 'none',
											boxShadow: 'none'
										}}
									/>
								) : (
									<p style={{ whiteSpace: 'pre-wrap', color: 'black' }}>{a.parsedNotes}</p>
								)}
								</div>
							)}
						</div>
					))
				)}
			</section>
		</div>
	)
}
