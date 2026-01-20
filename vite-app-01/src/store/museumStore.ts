// src/store/museumStore.ts
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface Artifact {
  id: string
  artifactPhoto: string // data URL or remote URL
  captionPhoto: string // data URL or remote URL
  parsedNotes: string
}

export interface Exhibition {
  id: string
  name: string
  artifacts: Artifact[]
}

export interface Museum {
  id: string
  ownerId: string // user id from authStore
  name: string
  exhibitions: Exhibition[]
}

interface MuseumState {
  museums: Museum[]
  // Museums
  addMuseum: (ownerId: string, name: string) => string
  removeMuseum: (museumId: string) => void
  getMuseumsByOwner: (ownerId: string) => Museum[]
  // Exhibitions
  addExhibition: (museumId: string, name: string) => string
  updateExhibition: (museumId: string, exhibitionId: string, patch: Partial<Exhibition>) => void
  removeExhibition: (museumId: string, exhibitionId: string) => void
  // Artifacts
  addArtifact: (museumId: string, exhibitionId: string, artifact: Omit<Artifact, 'id'>) => string
  updateArtifact: (
    museumId: string,
    exhibitionId: string,
    artifactId: string,
    patch: Partial<Artifact>
  ) => void
  removeArtifact: (museumId: string, exhibitionId: string, artifactId: string) => void
  moveArtifact: (museumId: string, exhibitionId: string, artifactId: string, direction: 'up' | 'down') => void
  // Helpers
  getMuseumById: (museumId: string) => Museum | undefined
  getExhibitionById: (museumId: string, exhibitionId: string) => Exhibition | undefined
}

export const useMuseumStore = create<MuseumState>()(
  persist(
    (set, get) => ({
      museums: [],

      // Museums
      addMuseum: (ownerId: string, name: string) => {
        const id = crypto.randomUUID()
        const museum: Museum = { id, ownerId, name, exhibitions: [] }
        set({ museums: [...get().museums, museum] })
        return id
      },
      removeMuseum: (museumId: string) => {
        set({ museums: get().museums.filter((m) => m.id !== museumId) })
      },
      getMuseumsByOwner: (ownerId: string) => {
        return get().museums.filter((m) => m.ownerId === ownerId)
      },

      // Exhibitions
      addExhibition: (museumId: string, name: string) => {
        const id = crypto.randomUUID()
        set({
          museums: get().museums.map((m) =>
            m.id !== museumId
              ? m
              : { ...m, exhibitions: [...m.exhibitions, { id, name, artifacts: [] }] }
          ),
        })
        return id
      },
      updateExhibition: (museumId: string, exhibitionId: string, patch: Partial<Exhibition>) => {
        set({
          museums: get().museums.map((m) =>
            m.id !== museumId
              ? m
              : {
                  ...m,
                  exhibitions: m.exhibitions.map((e) =>
                    e.id !== exhibitionId ? e : { ...e, ...patch }
                  ),
                }
          ),
        })
      },
      removeExhibition: (museumId: string, exhibitionId: string) => {
        set({
          museums: get().museums.map((m) =>
            m.id !== museumId
              ? m
              : { ...m, exhibitions: m.exhibitions.filter((e) => e.id !== exhibitionId) }
          ),
        })
      },

      // Artifacts
      addArtifact: (museumId: string, exhibitionId: string, artifact: Omit<Artifact, 'id'>) => {
        const id = crypto.randomUUID()
        set({
          museums: get().museums.map((m) =>
            m.id !== museumId
              ? m
              : {
                  ...m,
                  exhibitions: m.exhibitions.map((e) =>
                    e.id !== exhibitionId
                      ? e
                      : { ...e, artifacts: [...e.artifacts, { id, ...artifact }] }
                  ),
                }
          ),
        })
        return id
      },
      updateArtifact: (museumId, exhibitionId, artifactId, patch) => {
        set({
          museums: get().museums.map((m) =>
            m.id !== museumId
              ? m
              : {
                  ...m,
                  exhibitions: m.exhibitions.map((e) =>
                    e.id !== exhibitionId
                      ? e
                      : {
                          ...e,
                          artifacts: e.artifacts.map((a) => (a.id === artifactId ? { ...a, ...patch } : a)),
                        }
                  ),
                }
          ),
        })
      },
      removeArtifact: (museumId, exhibitionId, artifactId) => {
        set({
          museums: get().museums.map((m) =>
            m.id !== museumId
              ? m
              : {
                  ...m,
                  exhibitions: m.exhibitions.map((e) =>
                    e.id !== exhibitionId
                      ? e
                      : { ...e, artifacts: e.artifacts.filter((a) => a.id !== artifactId) }
                  ),
                }
          ),
        })
      },
      moveArtifact: (museumId, exhibitionId, artifactId, direction) => {
        set({
          museums: get().museums.map((m) =>
            m.id !== museumId
              ? m
              : {
                  ...m,
                  exhibitions: m.exhibitions.map((e) => {
                    if (e.id !== exhibitionId) return e
                    const index = e.artifacts.findIndex((a) => a.id === artifactId)
                    if (index === -1) return e
                    const newIndex = direction === 'up' ? index - 1 : index + 1
                    if (newIndex < 0 || newIndex >= e.artifacts.length) return e
                    const newArtifacts = [...e.artifacts]
                    const [item] = newArtifacts.splice(index, 1)
                    newArtifacts.splice(newIndex, 0, item)
                    return { ...e, artifacts: newArtifacts }
                  }),
                }
          ),
        })
      },

      // Helpers
      getMuseumById: (museumId) => get().museums.find((m) => m.id === museumId),
      getExhibitionById: (museumId, exhibitionId) =>
        get()
          .museums.find((m) => m.id === museumId)
          ?.exhibitions.find((e) => e.id === exhibitionId),
    }),
    { name: 'museum-data' }
  )
)