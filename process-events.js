// Assumes we've loaded the data into `rawAreas`, `rawEvents`, and `rawQualities`
// Produces `events`

const events = (()=>{

const qualitiesById = qualities => {
	const map = {}
	for(const q of qualities) map[q.Id] = q.Name.trim()
	return map
}

const qualities = qualitiesById(rawQualities)
const areas = rawAreas

function Q(id) {
	const name = qualities[id]
	if(name == null) throw new Error('No Quality Name for '+id)
	return name
}

function QId(name) {
	for(const id in qualities) {
		if(qualities[id] === name) return +id
	}
	throw new Error('No Quality named '+name)
}

function Qa(str) {
	if(str == null) return str
	return str.replace(/(\[qb?:)(\d+)\]/g, function(all, start, id) {
		return start + Q(id) + ']'
	})
}

function qQ(qs) {
	const out = {}
	for(const q of qs) {
		const name = Q(q.AssociatedQualityId ?? q.AssociatedQuality.Id)
		let cond = ''
		const lo = q.MinLevel ?? Qa(q.MinAdvanced)
		const hi = q.MaxLevel ?? Qa(q.MaxAdvanced)
		if(lo == null) {
			if(hi == null) cond = '@'+(q.DifficultyLevel??Qa(q.DifficultyAdvanced))
			else cond = '<='+hi
		} else {
			if(hi == null) cond = '>='+lo
			else cond = ''+lo+'..'+hi
		}
		out[name] = cond
	}
	return out
}

function dQ(qs) {
	const out = {}
	for(const q of qs) {
		const set = q.SetToExactly ?? Qa(q.SetToExactlyAdvanced)
		const change = '' + (Qa(q.ChangeByAdvanced) ?? q.Level)
		const sign = change.substr(0,1) === '-' ? '' : '+'
		const name = Q(q.AssociatedQualityId ?? q.AssociatedQuality.Id)
		out[name] = set != null ? '=' + set : sign + change
	}
	return out
}

function A(id) {
	for(const a of areas) {
		if(a.Id === id) return a.Name
	}
	return ''+id
}

function E(id) {
	for(const e of rawEvents) {
		if(e.Id === id) return {Id:id, Name:e.Name}
	}
	return {Id:id}
}

const ignore = {
	DateTimeCreated: true,
	// Id: true,  // Might be for LinkToEvent or LimitedToArea
	Image: true
}

function processProperty(out, obj, k, v) {
	if(v == null) return
	else if(Array.isArray(v) && v.length == 0) return
	else if(!v) return
	else if(ignore[k]) return
	else if(k === 'AssociatedQualityId') out[k] = Q(obj[k])
	else if(k === 'QualitiesRequired') out[k] = qQ(v)
	else if(k === 'QualitiesAffected') out[k] = dQ(v)
	else if(k === 'LimitedToArea') out[k] = A(v.Id)
	else if(k === 'LinkToEvent') {
		out[k] = E(v.Id)
		out.QualitiesAffected ??= {}
		out.QualitiesAffected['#GotoEvent'] = out[k].Id+': '+out[k].Name
	} else if(k === 'ExoticEffects') {
		out.QualitiesAffected ??= {}
		out.QualitiesAffected['#ExoticEffects'] = v
	} else if(typeof obj[k] === 'object') out[k] = process(obj[k])
	else out[k] = v
}

function process(obj) {
	let out
	if(Array.isArray(obj)) {
		out = obj.filter(skipTesting).map(process)
	} else if(typeof obj === 'object') {
		out = {}
		for(const k in obj) {
			const v = obj[k]
			processProperty(out, obj, k, v)
		}
	} else out = obj
	return out
}

function skipTesting(event) {
	if(event.LimitedToArea && A(event.LimitedToArea.Id) === "Limbo") {
		return false
	}
	const KeyOfDreams = QId('Key of Dreams')  // 474
	if(event.QualitiesRequired && event.QualitiesRequired.find(x => x.AssociatedQualityId === KeyOfDreams)) {
		return false
	}
	return true
}

function promoteBranches(events) {
	for(const e of events) {
		if(e.LimitedToArea) {
			e.QualitiesRequired ??= {}
			e.QualitiesRequired.Location = e.LimitedToArea
		}
		for(const b of e.ChildBranches ?? []) {
			b.QualitiesRequired = {...e.QualitiesRequired, ...(b.QualitiesRequired ?? {})}
			b.QualitiesRequired.Event = e.Id + ' - ' + e.Name
			events.push(b)
		}
		delete e.ChildBranches
	}
	return events
}

return promoteBranches(process(rawEvents.filter(skipTesting)))
})()
