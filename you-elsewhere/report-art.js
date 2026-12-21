// The two settings share choice IDs but have different briefs.
export function reportArt(state, work) {
 const id = state?.main?.[0]?.id
 if (!['waste','sound','welcome'].includes(id)) return ''
 return '/Manda/you-elsewhere/assets/reports/'+(work?'job':'grad')+'-'+id+'.jpg'
}
