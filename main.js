let xQuality, qualityDescription, U

function box(x, y, w, h, style) {
	if(style == null) style = ''; else style = ' '+style
	return N('div', {
		class: 'box'+style,
		style: {
			left: x+'px', top: y+'px',
			width: w+'px', height: h+'px'
		}
	})
}

// ---------------------------------------------------------------------

const remap = (x, l, h, lo, hi) => (x-l)/(h-l) * (hi-lo) + lo

// ---------------------------------------------------------------------

const arrow = (x,y, w,h) => {
	const faceLeft = w<0; curveDown = h<0
	w = Math.abs(w), h = Math.abs(h)
	if(faceLeft) x=x-w;  if(curveDown) y=y-h
	const front = Math.min(w,h)+'px', back='10px'
	const r = ['0', '0', front, back]
	let t
	if(faceLeft) { t=r[2]; r[2]=r[3]; r[3]=t }
	if(curveDown) {
		t=r[0]; r[0]=r[3]; r[3]=t
		t=r[1]; r[1]=r[2]; r[2]=t
	}
	const noBorder = 'border-' + (curveDown ? 'bottom' : 'top')
	const backBorder = 'border-' + (faceLeft ? 'right' : 'left') + '-width'
	const style = {
		'box-sizing': 'border-box',
		position: 'absolute', left: x+'px', top: y+'px',
		width: w+'px', height: h+'px',
		'border-radius': r.join(' '),
		border: '2px solid black'
	}
	style[noBorder] = 'none'
	style[backBorder] = '10px'
	return N('div', {style: style})
}

// ---------------------------------------------------------------------

function behind(a, b) {
	let r
	if(Math.abs(a.x-b.x) < 1) r = a.w >= b.w
	else r = b.x > a.x && b.x-a.x < a.w
	return r
}

function addBox(i, boxes, order) {
	const a = boxes[i]
	if(!a.visited) {
		a.visited = true
		let y = -Infinity
		for(let j=0; j<boxes.length; ++j) if(j !== i) {
			const b = boxes[j]
			if(behind(b, a)) {
				addBox(j, boxes, order)
				y = Math.max(y, b.y)
			}
		}
		a.y = Math.max(a.y, y+3)
		order.push(a)
	}
}

function topoSort(boxes) {
	const sorted = []
	for(let i=0; i<boxes.length; ++i) addBox(i, boxes, sorted)
	return sorted
}

// ---------------------------------------------------------------------

let boxes = []
const info = N('p', {style: {margin: '1ex'}})
const graph = N('div', {style: { width: '95vw', height: '160px', margin: '1ex auto', position: 'relative' }})
const details = N('div')

function result(obj, title, parent, q, description) {
	if(obj == null && description == null) return
	N(parent, N('h5', title))
	if(description != null) N(parent, N('p', description))
	const items = []
	for(const quality in obj) {
		let link = false, target = null
		if(quality === 'Event') target = 'event'
		else if(quality === q) target = 'thisQuality'
		else if(quality === 'Location') target = 'location'
		else if(quality.substr(0,1) === '#') link = false
		else link = true
		const item = N('li',
			link ? N('a', {href: currentPage+'?'+quality}, quality) : quality,
			': ', ''+obj[quality])
		if(target != null) items[target] = item
		else items.push(item)
	}
	if(items.location != null) items.unshift(items.location)
	if(items.event != null) items.unshift(items.event)
	items.unshift(items.thisQuality)
	N(parent, N('ul', ...items))
}

function eventDetail(e, q) {
	let title
	if(e.QualitiesRequired?.Event != null) {
		title = e.QualitiesRequired.Event.replace(' ', '.'+e.Id+' ') + ' => '+e.Name
	} else title = e.Id + ' - ' + e.Name
	const detail = N('div',
		{ style: { margin: '1ex' }},
		N('hr'),
		N('h4', title),
		N('p', e.Description))
	result(e.QualitiesRequired, 'Required', detail, q)
	result(e.QualitiesAffected, 'Affected', detail, q)
	result(e.DefaultEvent?.QualitiesAffected, 'Default Result', detail, q, e.DefaultEvent?.Description)
	result(e.RareDefaultEvent?.QualitiesAffected, 'Rare Result', detail, q, e.RareDefaultEvent?.Description)
	result(e.SuccessEvent?.QualitiesAffected, 'Success Result', detail, q, e.SuccessEvent?.Description)
	result(e.RareSuccessEvent?.QualitiesAffected, 'Rare Success Result', detail, q, e.RareSuccessEvent?.Description)
	return detail
}

const toNumber = str => parseInt(str, 10)

function parseRequirement(r) {
	let lo, hi, m
	if(/^<=[0-9]+$/.test(r)) {
		hi = toNumber(r.substr(2))
	} else if(/^>=[0-9]+$/.test(r)) {
		lo = toNumber(r.substr(2))
	} else if(null != (m = /^([0-9]+)..([0-9]+)$/.exec(r))) {
		lo = toNumber(m[1])
		hi = toNumber(m[2])
	} else if(null != (m = /^@([0-9]+)$/.exec(r))) {
		lo = hi = toNumber(r.substr(1))
	} else if(r.substr(0,1) === '@') {
		lo = hi = NaN
	}
	return {lo: lo, hi: hi}
}

function eventsForQuality(events, q) {
	return events.filter(e => {
		const req = e.QualitiesRequired?.[q]
		if(req == null) return false
		const range = parseRequirement(req)
		return range.lo != null || range.hi != null
	})
}

function Qd(q) {
	for(const x of rawQualities) {
		if(x.Name === q) return x.Description
	}
	return ''
}

function setEvents(events, q) {
	qualityDescription.replaceChildren(document.createTextNode(Qd(q)))
	events = eventsForQuality(events, q)

	// compute range
	let L = Infinity, H = -Infinity  // actual values
	let lo, hi  // graph range
	events.forEach(e => {
		const range = parseRequirement(e.QualitiesRequired[q])
		if(Number.isNaN(range.lo) || Number.isNaN(range.hi)) return
		L = Math.min(L, range.lo ?? range.hi)
		H = Math.max(H, range.hi ?? range.lo)
		const l = range.lo ?? range.hi - 5, h = range.hi ?? range.lo + 5
		lo = Math.min(l, lo ?? l)
		hi = Math.max(h, hi ?? h)
	})
	if(lo == null && hi != null) lo = hi - 1
	else if(hi == null && lo != null) hi = lo + 1
	info.textContent = events.length+' storylets, checking for quality values from '+L+' to '+H
	boxes.length = 0
	const w = graph.clientWidth-6 // - 3*(events.length+1)
	const h = graph.clientHeight-10 // - 3*(events.length+1)
	events.forEach((e,i) => {
		const range = parseRequirement(e.QualitiesRequired[q])
		if(Number.isNaN(range.lo) || Number.isNaN(range.hi)) range.lo = range.hi = L
		if(range.lo != null && range.hi === range.lo) range.hi = range.lo + 1 
		const x = remap(range.lo ?? lo, lo, hi, 0, w)
		const x2 = remap(range.hi ?? hi, lo, hi, 0, w)
		const y = 25, height = 100
		const width = Math.max(x2 - x, 0.99)
		const openL = range.lo == null, openR = range.hi == null
		const style = openL ? 'left' : (openR ? 'right' : null)
		boxes.push({i: i, x: x, y: y, w: width, h: height, style: style})
	})
	const sorted = topoSort(boxes)
	let bottom = 0
	boxes.forEach(b => bottom = Math.max(bottom, b.y + b.h))
	N(graph, {style: {height: (bottom+25)+'px'}})
	const elts = sorted.map(b => box(b.x+3, b.y, b.w, b.h, b.style))
	graph.replaceChildren(...elts)

	boxes.sort((a,b) => a.x !== b.x ? a.x - b.x : a.w - b.w)
	details.replaceChildren(...boxes.map(b => eventDetail(events[b.i], q)))
}


// ---------------------------------------------------------------------

const qualityCount = {}
for(const event of events) {
	for(const name in event.QualitiesRequired) {
		if(name !== 'Location' && name !== 'Event') {
			qualityCount[name] = (qualityCount[name]??0) + 1
		}
	}
}
const qualities = new Set()
for(const name in qualityCount) {
	if(qualityCount[name] > 1) qualities.add(name)
}
const qualityOptions = [...qualities].sort()


// ---------------------------------------------------------------------

const body = document.body
N(body, N('div', {style: {padding: '1ex'}}, N('label', 'X-axis: ',
	xQuality = N('select', {
		name: 'x',
		change: function(evt) {
			setEvents(events, evt.srcElement.value)
			U.search = xQuality.value
			window.history.pushState(null, '', U.href)
		}
	}, qualityOptions.map(q => N('option', q)))),
	qualityDescription = N('div', {style: {'font-style': 'italic', margin: '1em'}})
))
N(body, info, graph, details)
xQuality.focus()

graph.addEventListener('click', evt => {
	if(graph.querySelector('.box.flat')) {
		for(const box of graph.querySelectorAll('.box.flat')) {
			box.classList.remove('flat')
		}
	} else {
		for(const box of graph.querySelectorAll('.box')) {
			box.classList.add('flat')
		}
	}
})

let selected = Math.floor(qualityOptions.length * Math.random())
U = new URL(window.location.href);  U.search = ''
const currentPage = U.href
if(window.location.search !== '') {
	xQuality.value = decodeURI(window.location.search).substr(1)
} else {
	xQuality.value = qualityOptions[selected]
	U.search = xQuality.value
	window.history.replaceState(null, '', U.href)
}
window.addEventListener('popstate', function(evt) {
	xQuality.value = decodeURI(window.location.search).substr(1)
	setEvents(events, xQuality.value)
})
setEvents(events, xQuality.value)
