// Each gloss offers one way a word might feel. The groups overlap so a person
// can browse nearby meanings and decide which, if any, describe their experience.
export type Distinction = { word: string; meaning: string }

function entry(word: string, meaning: string): Distinction {
	return { word, meaning }
}

export const clusters: { title: string; entries: Distinction[] }[] = [
	{
		title: 'Calm & relief',
		entries: [
			entry('Calm', 'quiet or steady inside'),
			entry('Relieved', 'some weight or pressure has lifted'),
			entry('Content', 'this feels like enough'),
			entry('At ease', 'comfortable enough to let my guard down'),
			entry('Peaceful', 'a moment without an inner struggle'),
			entry('Grounded', 'steady and aware of what’s around me'),
			entry('Reassured', 'a worry feels less pressing'),
			entry('Unburdened', 'free of something I had been carrying'),
			entry('Rested', 'my energy has had a chance to return'),
		],
	},
	{
		title: 'Fear & worry',
		entries: [
			entry('Uneasy', 'something feels off, maybe without a clear reason'),
			entry('Anxious', 'on edge about what could happen'),
			entry('Wary', 'inclined to approach with care'),
			entry('Nervous', 'a flutter of tension about what’s ahead'),
			entry('Worried', 'turning a particular concern over in my mind'),
			entry('Apprehensive', 'bracing for something that might be difficult'),
			entry('Afraid', 'a sense of danger to me or something I care about'),
			entry('Panicked', 'a sudden rush of fear and urgency'),
			entry('Terrified', 'fear so strong it fills my attention'),
		],
	},
	{
		title: 'Mixed feelings',
		entries: [
			entry('Torn', 'pulled in different directions'),
			entry('Unsure', 'still finding out what fits'),
			entry('Conflicted', 'more than one thing feels true and they clash'),
			entry('Ambivalent', 'drawn toward and away from the same thing'),
			entry('Bittersweet', 'pleasure and sadness woven together'),
			entry('Hesitant', 'nearly ready, with something holding me back'),
			entry('Reluctant', 'willing to go ahead, though part of me resists'),
			entry(
				'Cautiously hopeful',
				'allowing for a good outcome while holding back'
			),
			entry(
				'Surprised at myself',
				'my own reaction is different from what I expected'
			),
		],
	},
	{
		title: 'Curiosity & hope',
		entries: [
			entry('Excited', 'energized by a possibility'),
			entry('Hopeful', 'able to imagine something going well'),
			entry('Curious', 'drawn to find out more'),
			entry('Intrigued', 'a particular mystery has caught my interest'),
			entry('Fascinated', 'so interested it’s hard to look away'),
			entry('Eager', 'keen to get started'),
			entry('Inspired', 'something has stirred an idea or a wish to act'),
			entry('Optimistic', 'inclined to expect things to go well'),
			entry('Encouraged', 'a little more willing to keep trying'),
		],
	},
	{
		title: 'Sadness & longing',
		entries: [
			entry('Sad', 'a sense of sorrow or loss'),
			entry('Lonely', 'missing a sense of connection'),
			entry('Wistful', 'fondness mixed with a wish for something out of reach'),
			entry('Homesick', 'aching for familiar people, places or routines'),
			entry('Nostalgic', 'a warm pull toward a time gone by'),
			entry('Melancholy', 'a quiet sadness that lingers'),
			entry('Bereft', 'keenly aware of an absence'),
			entry('Heartbroken', 'a deep ache over something precious'),
			entry('Grief-stricken', 'overcome by the loss of someone or something'),
		],
	},
	{
		title: 'Anger & friction',
		entries: [
			entry('Frustrated', 'running up against an obstacle'),
			entry('Angry', 'a strong impulse to push back'),
			entry('Resentful', 'a lingering sense of unfairness'),
			entry('Irritated', 'something small keeps getting under my skin'),
			entry('Impatient', 'wanting things to move along faster'),
			entry('Exasperated', 'my patience has worn thin after repeated effort'),
			entry('Indignant', 'moved to protest what feels wrong'),
			entry('Furious', 'anger that feels fierce and hard to contain'),
			entry('Defiant', 'determined to resist being told what to do'),
		],
	},
	{
		title: 'Care & affection',
		entries: [
			entry('Tender', 'soft, open, easily moved'),
			entry('Grateful', 'touched by something received'),
			entry('Vulnerable', 'aware of how much something could affect me'),
			entry('Affectionate', 'wanting to show fondness'),
			entry(
				'Compassionate',
				'moved by someone’s difficulty and wishing them ease'
			),
			entry('Protective', 'an urge to keep someone or something safe'),
			entry('Moved', 'something has reached me deeply'),
			entry('Smitten', 'swept up in an attraction'),
			entry('Loving', 'full of warmth and care for someone'),
		],
	},
	{
		title: 'Distance & fatigue',
		entries: [
			entry('Distant', 'a sense of space between me and what’s happening'),
			entry('Numb', 'little feeling coming through'),
			entry('Drained', 'very little energy left'),
			entry('Detached', 'watching from the outside, even while taking part'),
			entry('Indifferent', 'little pull in either direction'),
			entry('Bored', 'wanting something to hold my attention'),
			entry('Listless', 'hard to find the spark to begin anything'),
			entry('Weary', 'tired of how long something has gone on'),
			entry('Depleted', 'as though I’ve given all I have to give'),
		],
	},
	{
		title: 'Hurt & disappointment',
		entries: [
			entry('Hurt', 'something touched a sore spot'),
			entry('Disappointed', 'a gap between what I hoped for and what happened'),
			entry('Overlooked', 'a sense of having gone unseen'),
			entry('Misunderstood', 'how I came across feels far from what I meant'),
			entry('Left out', 'wanting to be included and feeling outside the group'),
			entry('Rejected', 'a painful sense of being turned away'),
			entry('Betrayed', 'a sense that trust has been broken'),
			entry('Envious', 'wanting something someone else has'),
			entry('Jealous', 'afraid of losing a place I value in someone’s life'),
		],
	},
	{
		title: 'Joy & delight',
		entries: [
			entry('Joyful', 'a bright sense of delight'),
			entry('Proud', 'pleased with something I value or have done'),
			entry('Playful', 'drawn to have a little fun'),
			entry('Happy', 'feeling good about how things are'),
			entry('Amused', 'something strikes me as funny'),
			entry('Delighted', 'taken by a welcome little pleasure'),
			entry('Satisfied', 'pleased with how something turned out'),
			entry('Elated', 'a rising rush of happiness'),
			entry('Triumphant', 'the thrill of getting through a challenge'),
		],
	},
	{
		title: 'Shame & regret',
		entries: [
			entry('Embarrassed', 'uncomfortably aware of being seen'),
			entry('Guilty', 'uneasy about something I did or left undone'),
			entry('Ashamed', 'a painful feeling about who I am'),
			entry('Self-conscious', 'caught up in how I might come across'),
			entry('Awkward', 'unsure how to act in the moment'),
			entry('Exposed', 'feeling more visible than I meant to be'),
			entry('Humiliated', 'a painful sense of having lost dignity'),
			entry('Regretful', 'wishing I had chosen differently'),
			entry('Remorseful', 'sorrow about harm I may have caused'),
		],
	},
	{
		title: 'Surprise & confusion',
		entries: [
			entry('Surprised', 'something went differently than I expected'),
			entry('Startled', 'a quick jolt at something unexpected'),
			entry('Amazed', 'delighted by something hard to believe'),
			entry('Awestruck', 'struck by the scale or beauty of something'),
			entry('Stunned', 'taking a moment to absorb what happened'),
			entry('Confused', 'having trouble making sense of the pieces'),
			entry('Puzzled', 'one part in particular doesn’t add up'),
			entry('Disoriented', 'struggling to find my bearings'),
			entry('Skeptical', 'uncertain whether something is true'),
		],
	},
	{
		title: 'Belonging',
		entries: [
			entry('Connected', 'a sense of closeness or shared experience'),
			entry('Welcomed', 'there seems to be room here for me'),
			entry('Accepted', 'free to be myself around others'),
			entry('Understood', 'what matters to me seems to have come across'),
			entry('Valued', 'a sense that my presence or contribution matters'),
			entry('Cherished', 'feeling precious to someone'),
			entry('Supported', 'aware I have help to lean on'),
			entry('Trusting', 'willing to rely on someone or something'),
			entry('Safe', 'able to let myself relax here'),
		],
	},
	{
		title: 'Pressure & overwhelm',
		entries: [
			entry('Overwhelmed', 'more is happening than I can take in at once'),
			entry('Stressed', 'feeling the weight of demands on me'),
			entry('Restless', 'an urge to move or change something'),
			entry('Agitated', 'stirred up and finding it hard to settle'),
			entry('Rushed', 'feeling short of the time I need'),
			entry('Overstimulated', 'too much sound, light, activity or contact'),
			entry('Trapped', 'unable to see a way out right now'),
			entry('Helpless', 'unsure how to affect what’s happening'),
			entry('Discouraged', 'finding it harder to believe my effort will help'),
		],
	},
	{
		title: 'Courage & resolve',
		entries: [
			entry('Confident', 'trusting my ability to handle this'),
			entry('Capable', 'aware of what I can do'),
			entry('Determined', 'committed to seeing something through'),
			entry('Courageous', 'willing to act even with fear present'),
			entry('Empowered', 'a sense that I can make a difference'),
			entry('Free', 'space to choose my own direction'),
			entry('Energized', 'a fresh supply of energy to use'),
			entry('Focused', 'my attention settles on one thing'),
			entry('Ready', 'a sense that I can begin'),
		],
	},
	{
		title: 'Aversion & doubt',
		entries: [
			entry('Uncomfortable', 'something here doesn’t sit well with me'),
			entry('Guarded', 'holding some of myself back'),
			entry('Suspicious', 'wondering whether there’s more than I can see'),
			entry('Distrustful', 'reluctant to rely on what I’m hearing or seeing'),
			entry('Disillusioned', 'an idea I once trusted has lost its appeal'),
			entry('Disgusted', 'a strong urge to turn away from something'),
			entry('Repulsed', 'an intense wish to put distance between us'),
			entry('Contemptuous', 'an impulse to look down on someone or something'),
			entry('Cynical', 'finding it hard to believe in good intentions'),
		],
	},
]
