// @ts-nocheck
const CORS_HEADERS = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Methods': 'GET, OPTIONS',
	'Access-Control-Allow-Headers': 'Content-Type',
	'Cache-Control': 'no-cache, no-store, must-revalidate',
	'Pragma': 'no-cache',
	'Expires': '0'
};

let lastE621RequestAt = 0;

function normalizeCategory(value) {
	return String(value || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
}

function jsonResponse(data, status = 200, headers = CORS_HEADERS) {
	return new Response(JSON.stringify(data), {
		status,
		headers: {
			'Content-Type': 'application/json',
			...headers
		}
	});
}

const CATEGORY_FAMILIES = {
	disgust: ['disgust', 'disgusted', 'gross', 'ew', 'eww'],
	cringe: ['cringe', 'cringy', 'cringey'],
	facepalm: ['facepalm'],
	pout: ['pout', 'pouting'],
	nope: ['nope'],
	shrug: ['shrug', 'shrugging'],
	bored: ['bored'],
	smug: ['smug'],
	poke: ['poke', 'poking'],
	pinch: ['pinch', 'pinching'],
	boop: ['boop', 'touch'],
	lurk: ['lurk', 'lurking'],
	shoot: ['shoot', 'shooting'],
	lick: ['lick', 'licking'],
	fluff: ['fluff'],
	comfy: ['comfy'],
	lay: ['lay', 'lying'],
	tail: ['tail', 'wag'],
	holo: ['holo'],
	kitsune: ['kitsune'],
	senko: ['senko'],
	shiro: ['shiro'],
	spank: ['spank', 'spanking'],
	stare: ['stare', 'staring'],
	yeet: ['yeet'],
	nosebleed: ['nosebleed'],
	baka: ['baka'],
	nom: ['nom'],
	feed: ['feed'],
	sleep: ['sleep'],
	think: ['think'],
	thumbsup: ['thumbsup'],
	yawn: ['yawn'],
	nod: ['nod'],
	handshake: ['handshake'],
	lewd: ['lewd', 'nsfw'],
	hentai: ['hentai', 'ecchi'],
	pussy: ['pussy'],
	blowjob: ['blowjob', 'blow_job', 'bj', 'fellatio', 'suck', 'sucking'],
	anal: ['anal'],
	cum: ['cum'],
	fuck: ['fuck', 'fucking'],
	pussylick: ['pussylick', 'kuni'],
	solo: ['solo', 'solo_female'],
	solomale: ['solomale', 'solo_male'],
	threesomefff: ['threesomefff', 'threesome_fff'],
	threesomeffm: ['threesomeffm', 'threesome_ffm'],
	threesomemmf: ['threesomemmf', 'threesome_mmf'],
	yaoi: ['yaoi'],
	yuri: ['yuri'],
	trap: ['trap'],
	neko: ['neko', 'nekomimi', 'cat_girl'],
	waifu: ['waifu'],
	hug: ['hug', 'hugging'],
	kiss: ['kiss', 'kissing'],
	pat: ['pat', 'patting', 'headpat', 'pats'],
	slap: ['slap', 'slapping'],
	smile: ['smile', 'smiling'],
	cry: ['cry', 'crying'],
	laugh: ['laugh', 'laughing'],
	wave: ['wave', 'waving'],
	wink: ['wink', 'winking'],
	dance: ['dance', 'dancing'],
	blush: ['blush', 'blushing'],
	punch: ['punch', 'punching'],
	kick: ['kick', 'kicking'],
	bite: ['bite', 'biting'],
	cuddle: ['cuddle', 'cuddling'],
	tickle: ['tickle', 'tickling'],
	handhold: ['handhold', 'handholding'],
	highfive: ['highfive'],
	happy: ['happy', 'joy', 'joyful'],
	sad: ['sad', 'sorrow'],
	angry: ['angry', 'mad'],
	thighs: ['thighs'],
	zettairyouiki: ['zettairyouiki', 'zettai_ryouiki'],
	underboob: ['underboob'],
	gag: ['gag', 'gagging'],
	feet: ['feet', 'foot']
};

const DONMAI_NSFW_TAGS = [
	'1girl', '1boy', '2girls', '3girls', 'ahegao', 'anal', 'ass', 'ass_grab', 'boobs', 'breasts', 'butt', 'cum',
	'cum_on_face', 'cunnilingus', 'dick', 'facial', 'fingering', 'footjob', 'gag', 'handjob', 'hentai', 'lewd',
	'naked', 'nipples', 'oral', 'pussy', 'pussylick', 'strapon', 'uncensored', 'vaginal', 'yaoi', 'yuri', 'trap',
	'blowjob', 'fuck', 'solo_female', 'solo_male', 'threesome_fff', 'threesome_ffm', 'threesome_mmf', 'thighs', 'underboob', 'zettairyouiki'
];
const BLOCKED_NSFW_AGE_TAGS = new Set(['child', 'cub', 'loli', 'lolicon', 'shota', 'shotacon', 'underage', 'young']);
// Checked locally on every NSFW result, in addition to the set above. Matches whole words inside a tag, so
// "oppai_loli" and "loli_(style)" are caught as well as "loli".
const BLOCKED_NSFW_AGE_WORDS = new Set([
	'child', 'children', 'kid', 'kids', 'cub', 'cubs', 'loli', 'lolis', 'lolicon', 'shota', 'shotas', 'shotacon',
	'toddler', 'toddlers', 'toddlercon', 'baby', 'babies', 'infant', 'preteen', 'preteens', 'minor', 'minors',
	'underage', 'underaged', 'kindergarten', 'kindergartener', 'randoseru'
]);
const BLOCKED_NSFW_AGE_PHRASES = ['aged_down', 'age_regression', 'elementary_school', 'little_girl', 'little_boy', 'young_girl', 'young_boy'];

const SFW_PROVIDER_MAP = {
	nekosbest: {
		supportsAliasTags: true,
		supportedTags: ['neko', 'waifu', 'angry', 'hug', 'kiss', 'slap', 'pat', 'poke', 'wave', 'smile', 'highfive', 'handshake', 'bite', 'blush', 'bored', 'cry', 'dance', 'facepalm', 'feed', 'happy', 'laugh', 'nod', 'nom', 'nope', 'pout', 'shrug', 'sleep', 'smug', 'stare', 'think', 'thumbsup', 'tickle', 'wink', 'yawn', 'yeet', 'lurk', 'shoot', 'baka', 'kick', 'wag', 'kitsune', 'handhold'],
		canonicalToSource: {
			neko: 'neko',
			waifu: 'waifu',
			angry: 'angry',
			disgust: 'facepalm',
			cringe: 'facepalm',
			facepalm: 'facepalm',
			pout: 'pout',
			nope: 'nope',
			shrug: 'shrug',
			bored: 'bored',
			smug: 'smug',
			boop: 'poke',
			lurk: 'lurk',
			shoot: 'shoot',
			poke: 'poke',
			stare: 'stare',
			yeet: 'yeet',
			hug: 'hug',
			kiss: 'kiss',
			pat: 'pat',
			slap: 'slap',
			smile: 'smile',
			cry: 'cry',
			laugh: 'laugh',
			wave: 'wave',
			wink: 'wink',
			dance: 'dance',
			blush: 'blush',
			punch: 'punch',
			bite: 'bite',
			cuddle: 'cuddle',
			tickle: 'tickle',
			highfive: 'highfive',
			happy: 'happy',
			baka: 'baka',
			kick: 'kick',
			tail: 'wag',
			kitsune: 'kitsune',
			handhold: 'handhold'
		}
	},
	nekoslife: {
		supportsAliasTags: true,
		supportedTags: ['neko', 'hug', 'pat', 'kiss', 'slap', 'poke', 'tickle', 'feed', 'cuddle', 'fox_girl', 'waifu', 'smug'],
		canonicalToSource: {
			neko: 'neko',
			waifu: 'waifu',
			hug: 'hug',
			kiss: 'kiss',
			pat: 'pat',
			boop: 'poke',
			poke: 'poke',
			slap: 'slap',
			tickle: 'tickle',
			cuddle: 'cuddle'
		}
	},
	kawaiired: {
		supportsAliasTags: true,
		supportedTags: ['hug', 'kiss', 'slap', 'pat', 'poke', 'cuddle', 'neko', 'waifu', 'smile', 'wave'],
		canonicalToSource: {
			neko: 'neko',
			waifu: 'waifu',
			hug: 'hug',
			kiss: 'kiss',
			slap: 'slap',
			pat: 'pat',
			cuddle: 'cuddle',
			smile: 'smile',
			wave: 'wave'
		}
	},
	otakugif: {
		supportsAliasTags: true,
		supportedTags: ['hug', 'kiss', 'pat', 'slap', 'poke', 'gag', 'pinch', 'lick', 'cuddle', 'cry', 'wave', 'wink', 'dance', 'smile', 'blush', 'pout', 'facepalm', 'shrug', 'handhold', 'tickle', 'bite', 'laugh', 'sad', 'nosebleed'],
		canonicalToSource: {
			disgust: 'facepalm',
			cringe: 'facepalm',
			facepalm: 'facepalm',
			pout: 'pout',
			shrug: 'shrug',
			boop: 'poke',
			poke: 'poke',
			pinch: 'pinch',
			lick: 'lick',
			hug: 'hug',
			kiss: 'kiss',
			pat: 'pat',
			slap: 'slap',
			smile: 'smile',
			cry: 'cry',
			laugh: 'laugh',
			wave: 'wave',
			wink: 'wink',
			dance: 'dance',
			blush: 'blush',
			bite: 'bite',
			cuddle: 'cuddle',
			tickle: 'tickle',
			handhold: 'handhold',
			sad: 'sad',
			nosebleed: 'nosebleed'
		}
	},
	purrbot: {
		// SFW only: PurrBot's NSFW results have no tags, so they cannot be age-checked.
		supportsAliasTags: false,
		canonicalToSource: {
			bite: 'bite',
			blush: 'blush',
			comfy: 'comfy',
			cry: 'cry',
			cuddle: 'cuddle',
			dance: 'dance',
			feed: 'feed',
			fluff: 'fluff',
			hug: 'hug',
			kiss: 'kiss',
			lay: 'lay',
			lick: 'lick',
			neko: 'neko',
			pat: 'pat',
			poke: 'poke',
			pout: 'pout',
			slap: 'slap',
			smile: 'smile',
			tail: 'tail',
			tickle: 'tickle',
			holo: 'holo',
			senko: 'senko',
			shiro: 'shiro',
			kitsune: 'kitsune',
			boop: 'poke'
		}
	},
	gifukai: {
		supportsAliasTags: false,
		canonicalToSource: {
			angry: 'angry',
			bite: 'bite',
			blush: 'blush',
			bored: 'bored',
			cry: 'cry',
			cuddle: 'cuddle',
			dance: 'dance',
			cringe: 'facepalm',
			facepalm: 'facepalm',
			feed: 'feed',
			handhold: 'handhold',
			handshake: 'handshake',
			happy: 'happy',
			highfive: 'highfive',
			hug: 'hug',
			kick: 'kick',
			kiss: 'kiss',
			laugh: 'laugh',
			lick: 'lick',
			nod: 'nod',
			nope: 'nope',
			pat: 'pat',
			pinch: 'pinch',
			poke: 'poke',
			pout: 'pout',
			punch: 'punch',
			shoot: 'shoot',
			shrug: 'shrug',
			slap: 'slap',
			sleep: 'sleep',
			smile: 'smile',
			smug: 'smug',
			spank: 'spank',
			stare: 'stare',
			think: 'think',
			thumbsup: 'thumbsup',
			tickle: 'tickle',
			wave: 'wave',
			wink: 'wink',
			yawn: 'yawn',
			yeet: 'yeet',
			boop: 'poke',
			nom: 'eat',
			tail: 'wag'
		}
	},
	safebooru: {
		supportsAliasTags: false,
		canonicalToSource: {
			feet: 'feet',
			lay: 'lying',
			tail: 'tail_wagging',
			handhold: 'holding_hands',
			hug: 'hug',
			kiss: 'kiss',
			cry: 'crying',
			dance: 'dancing',
			sleep: 'sleeping',
			nom: 'eating',
			sad: 'sad',
			laugh: 'laughing',
			angry: 'angry',
			neko: 'cat_girl',
			kitsune: 'fox_girl',
			wave: 'waving',
			pout: 'pout',
			yawn: 'yawning',
			pat: 'headpat',
			poke: 'poking',
			punch: 'punching',
			kick: 'kicking'
		}
	},
	klipy: {
		// Needs KLIPY_API_KEY. Listed for SFW categories that have few other sources.
		supportsAliasTags: false,
		canonicalToSource: {
			cringe: 'cringe',
			feet: 'feet',
			gag: 'gag',
			comfy: 'comfy',
			fluff: 'fluff',
			lay: 'lay',
			sad: 'sad',
			nosebleed: 'nosebleed',
			disgust: 'disgust',
			kick: 'kick',
			baka: 'baka'
		}
	},
	giphy: {
		supportsAliasTags: true,
		canonicalToSource: {}
	},
	konachan: {
		supportsAliasTags: false,
		supportedTags: ['waifu', 'neko', 'hug', 'kiss', 'pat', 'slap', 'smile', 'cry', 'laugh', 'wave', 'wink', 'dance', 'blush', 'punch', 'kick', 'bite', 'lick', 'cuddle', 'tickle', 'highfive', 'handhold', 'happy', 'sad', 'angry', 'bored', 'pout', 'stare', 'cringe', 'facepalm', 'shrug', 'nope'],
		canonicalToSource: {
			waifu: 'waifu',
			neko: 'neko',
			hug: 'hug',
			kiss: 'kiss',
			pat: 'pat',
			slap: 'slap',
			smile: 'smile',
			cry: 'cry',
			laugh: 'laugh',
			wave: 'wave',
			wink: 'wink',
			dance: 'dance',
			blush: 'blush',
			punch: 'punch',
			kick: 'kick',
			bite: 'bite',
			lick: 'lick',
			cuddle: 'cuddle',
			tickle: 'tickle',
			highfive: 'highfive',
			handhold: 'handhold',
			happy: 'happy',
			sad: 'sad',
			angry: 'angry',
			bored: 'bored',
			pout: 'pout',
			stare: 'stare',
			cringe: 'cringe',
			facepalm: 'facepalm',
			shrug: 'shrug',
			nope: 'nope'
		}
	}
};

// Tag names shared by xbooru, TBIB and Gelbooru. Where a category has several, each search picks one at random.
const ANIMATED_BOORU_TAGS = {
	lewd: ['sex', 'vaginal', 'oral'],
	hentai: ['hentai', 'sex'],
	fuck: ['sex', 'vaginal', 'missionary', 'doggystyle', 'cowgirl_position', 'girl_on_top'],
	pussy: 'pussy',
	blowjob: ['fellatio', 'deepthroat'],
	anal: 'anal',
	cum: ['cum', 'facial', 'cum_in_mouth', 'cum_in_pussy'],
	pussylick: 'cunnilingus',
	solo: '1girl solo',
	solomale: ['solo male', 'male_focus solo', 'male_masturbation'],
	threesomefff: ['threesome yuri', 'threesome 3girls', 'yuri 3girls'],
	threesomeffm: ['ffm_threesome', 'threesome 2girls 1boy'],
	threesomemmf: ['mmf_threesome', 'threesome 2boys 1girl'],
	yaoi: 'yaoi',
	yuri: ['yuri', 'tribadism'],
	trap: ['trap', 'femboy', 'crossdressing'],
	neko: ['cat_girl', 'cat_ears', 'nekomimi'],
	waifu: '1girl',
	kitsune: ['fox_girl', 'fox_ears'],
	thighs: 'thighs',
	zettairyouiki: 'zettai_ryouiki',
	underboob: 'underboob',
	gag: ['gag', 'ball_gag']
};

// xbooru treats "solo" and "1girl" as the same tag, so it needs its own tags for these two.
const XBOORU_TAGS = {
	...ANIMATED_BOORU_TAGS,
	solo: 'solo_female',
	solomale: ['solo_male', 'male_only', 'male_masturbation']
};

// Tags that show a post does not fit the category it was found under.
const GROUP_TAGS = [
	'2girls', '3girls', 'multiple_girls', '2boys', '3boys', 'multiple_boys', 'hetero', 'yuri', 'yaoi', 'gay', 'sex',
	'group_sex', 'threesome', 'gangbang', 'fellatio', 'cunnilingus', 'duo', 'male/female', 'male/male', 'female/female'
];
const CATEGORY_CONFLICTS = {
	solo: new Set([...GROUP_TAGS, '1boy', 'male']),
	solomale: new Set([...GROUP_TAGS, '1girl', 'female']),
	threesomefff: new Set(['1boy', '2boys', 'multiple_boys', 'hetero', 'male', 'male/female', 'ffm_threesome', 'mmf_threesome'])
};

const NSFW_PROVIDER_MAP = {
	// nekos.life and nekobot.xyz are not used for NSFW: they return no tags, so results cannot be age-checked.
	nekosapi: {
		supportsAliasTags: true,
		supportedTags: ['anal', 'pussy'],
		canonicalToSource: {
			anal: 'anal',
			pussy: 'pussy'
		}
	},
	e621: {
		supportsAliasTags: true,
		supportedTags: DONMAI_NSFW_TAGS,
		canonicalToSource: {
			solo: 'solo_female',
			solomale: 'solo_male',
			threesomefff: 'threesome_fff',
			threesomeffm: 'threesome_ffm',
			threesomemmf: 'threesome_mmf'
		}
	},
	xbooru: {
		supportsAliasTags: false,
		canonicalToSource: XBOORU_TAGS
	},
	tbib: {
		supportsAliasTags: false,
		canonicalToSource: ANIMATED_BOORU_TAGS
	},
	yandere: {
		supportsAliasTags: true,
		supportedTags: DONMAI_NSFW_TAGS, // Yandere supports most anime tags like Danbooru
		canonicalToSource: {}
	},
	donmai: {
		// Anonymous searches allow 2 tags. rating: and filetype: do not count towards that.
		supportsAliasTags: false,
		canonicalToSource: {
			lewd: 'sex',
			hentai: 'sex',
			fuck: 'sex',
			pussy: 'pussy',
			blowjob: 'fellatio',
			anal: 'anal',
			cum: 'cum',
			pussylick: 'cunnilingus',
			solo: '1girl solo',
			solomale: '1boy solo',
			threesomefff: 'fff_threesome',
			threesomeffm: 'ffm_threesome',
			threesomemmf: 'mmf_threesome',
			yaoi: 'yaoi',
			yuri: 'yuri',
			trap: 'trap',
			neko: 'cat_girl',
			waifu: '1girl',
			kitsune: 'fox_girl',
			thighs: 'thighs',
			zettairyouiki: 'zettai_ryouiki',
			underboob: 'underboob',
			gag: 'gag'
		}
	},
	konachan: {
		supportsAliasTags: false,
		supportedTags: ['thighs', 'zettairyouiki', 'underboob', 'gag', 'hentai', 'blowjob', 'lewd', 'anal', 'cum', 'fuck', 'pussylick', 'solo', 'solomale', 'yaoi', 'yuri', 'trap', 'neko', 'waifu'],
		canonicalToSource: {
			thighs: 'thighs',
			zettairyouiki: 'zettairyouiki',
			underboob: 'underboob',
			gag: 'gag',
			hentai: 'hentai',
			blowjob: 'blowjob',
			lewd: 'lewd',
			anal: 'anal',
			cum: 'cum',
			fuck: 'fuck',
			pussylick: 'pussylick',
			solo: 'solo',
			solomale: 'solo_male',
			yaoi: 'yaoi',
			yuri: 'yuri',
			trap: 'trap',
			neko: 'neko',
			waifu: 'waifu'
		}
	},
	rule34: {
		supportsAliasTags: false,
		supportedTags: ['thighs', 'zettairyouiki', 'underboob', 'gag', 'hentai', 'blowjob', 'lewd', 'anal', 'cum', 'fuck', 'pussylick', 'solo', 'solomale', 'yaoi', 'yuri', 'trap', 'neko', 'waifu', 'threesomefff', 'threesomeffm', 'threesomemmf'],
		canonicalToSource: {
			thighs: 'thighs',
			zettairyouiki: 'zettai_ryouiki',
			underboob: 'underboob',
			gag: 'gag',
			hentai: 'hentai',
			blowjob: 'blowjob',
			lewd: 'lewd',
			anal: 'anal',
			cum: 'cum',
			fuck: 'sex',
			pussylick: 'cunnilingus',
			solo: 'solo',
			solomale: 'solo_male',
			yaoi: 'yaoi',
			yuri: 'yuri',
			trap: 'trap',
			neko: 'neko',
			waifu: 'waifu',
			threesomefff: 'threesome_fff',
			threesomeffm: 'ffm_threesome',
			threesomemmf: 'mmf_threesome'
		}
	},
	gelbooru: {
		// Needs GELBOORU_USER_ID and GELBOORU_API_KEY.
		supportsAliasTags: false,
		canonicalToSource: ANIMATED_BOORU_TAGS
	}
};
function resolveCategory(category) {
	const normalized = normalizeCategory(category);
	if (!normalized) return null;

	for (const [canonical, aliases] of Object.entries(CATEGORY_FAMILIES)) {
		if (aliases.includes(normalized)) {
			return {
				canonical,
				requested: normalized,
				aliases
			};
		}
	}

	return {
		canonical: normalized,
		requested: normalized,
		aliases: [normalized]
	};
}

function categoryFamilyIncludes(categoryInfo, text) {
	const normalizedText = normalizeCategory(text || '');
	if (!normalizedText) return false;
	return categoryInfo.aliases.some(alias => normalizedText.includes(alias));
}

function isLikelyImageOrGifUrl(url) {
	if (!url || typeof url !== 'string') return false;
	if (!url.startsWith('http')) return false;
	const lower = url.toLowerCase();
	return /\.(gif|jpg|jpeg|png|webp)(\?|$)/.test(lower);
}

function isLikelyGifUrl(url) {
	if (!url || typeof url !== 'string') return false;
	return /\.gif(\?|$)/i.test(url);
}

function allowsImageForSfwCategory(categoryInfo, sourceTag) {
	const canonical = normalizeCategory(categoryInfo?.canonical || '');
	const tag = normalizeCategory(sourceTag || '');
	const imageTags = new Set(['neko', 'waifu', 'holo', 'kitsune', 'senko', 'shiro']);
	return imageTags.has(canonical) || imageTags.has(tag);
}

function isImageHeavyTag(canonical) {
	return ['thighs', 'zettairyouiki', 'underboob'].includes(canonical);
}

function toTagList(tags) {
	const values = Array.isArray(tags)
		? tags
		: typeof tags === 'string'
			? tags.split(/\s+/)
			: Object.values(tags || {}).flat();

	return values
		.filter(tag => typeof tag === 'string')
		.map(tag => tag.trim().toLowerCase())
		.filter(Boolean);
}

function isBlockedNsfwAgeTag(tag) {
	if (BLOCKED_NSFW_AGE_TAGS.has(tag)) return true;
	const words = tag.split(/[^a-z0-9]+/).filter(Boolean);
	if (words.some(word => BLOCKED_NSFW_AGE_WORDS.has(word))) return true;
	const joined = `_${words.join('_')}_`;
	return BLOCKED_NSFW_AGE_PHRASES.some(phrase => joined.includes(`_${phrase}_`));
}

// Real people, 3D renders, furry art and western cartoons. Matches whole words inside a tag.
const NON_ANIME_WORDS = new Set([
	'cgi', 'sfm', 'mmd', 'koikatsu', 'koikatu', 'blender', 'render', 'rendered', 'daz', 'photo', 'photos', 'photograph',
	'photography', 'photorealistic', 'realistic', 'real', 'irl', 'cosplay', 'cosplayer', 'pornstar', 'furry', 'furries',
	'anthro', 'anthros', 'feral', 'scalie', 'yiff', 'western', 'cartoon', 'cartoons', 'disney', 'pixar', 'dreamworks',
	'nickelodeon', 'marvel', 'simpsons', 'futurama', 'incredibles', 'mlp', 'pony', 'ponies', 'equine', 'brony',
	'overwatch', 'fortnite', 'minecraft', 'roblox', 'mario', 'skullgirls',
	// On these sites the following tags mostly mark photos and videos of real people.
	'asian', 'nationality', 'jav', 'gravure', 'actress', 'amateur', 'webcam', 'selfie'
]);
const NON_ANIME_PHRASES = [
	'source_filmmaker', 'live_action', 'family_guy', 'american_dad', 'south_park', 'rick_and_morty', 'my_little_pony',
	'adventure_time', 'steven_universe', 'gravity_falls', 'ben_10', 'teen_titans', 'kim_possible', 'danny_phantom',
	'scooby_doo', 'looney_tunes', 'dc_comics', 'star_wars', 'ninja_turtles', 'league_of_legends', 'five_nights_at_freddy'
];
// Tags that anime posts usually carry. General sites leave many western posts unlabelled, so one of these is required there.
const ANIME_SIGNAL_TAG = /^(anime|anime_.*|hentai|manga|censored|mosaic_censoring|bar_censor|lowres|ahegao|doujin.*|japanese_text|.*_\(series\)|thighhighs|serafuku|school_uniform|zettai_ryouiki|cat_girl|cat_ears|fox_girl|fox_ears|animal_ears|nekomimi|kemonomimi|visual_novel|game_cg|erogos|commentary_request|copyright_request|artist_request|naruto.*|bleach|one_piece|pokemon.*|touhou|fate\/.*|vocaloid|genshin_impact|blue_archive|hololive|neon_genesis_evangelion|dragon_ball.*|sailor_moon|idolmaster|kantai_collection|azur_lane)$/;
const ANIME_SIGNAL_SOURCE = /pixiv|nijie|2chan\.net|e-hentai|dlsite|getchu/i;

function isNonAnimeTag(tag) {
	const words = tag.split(/[^a-z0-9]+/).filter(Boolean);
	if (words.some(word => NON_ANIME_WORDS.has(word) || word.startsWith('3d') || word.endsWith('3d'))) return true;
	const joined = `_${words.join('_')}_`;
	return NON_ANIME_PHRASES.some(phrase => joined.includes(`_${phrase}_`));
}

// requireSignal is for general sites, where a post without any anime tag is often not anime.
function isAnimePost(tags, source, requireSignal) {
	const list = toTagList(tags);
	if (list.some(isNonAnimeTag)) return false;
	return !requireSignal || list.some(tag => ANIME_SIGNAL_TAG.test(tag)) || ANIME_SIGNAL_SOURCE.test(String(source || ''));
}

function fitsCategory(tags, canonical) {
	const conflicts = CATEGORY_CONFLICTS[canonical];
	return !conflicts || !toTagList(tags).some(tag => conflicts.has(tag));
}

// Every NSFW result must pass this. A post with no tags cannot be checked, so it is rejected.
function passesNsfwAgeCheck(tags) {
	const list = toTagList(tags);
	return list.length > 0 && !list.some(isBlockedNsfwAgeTag);
}

async function fetchJsonWithTimeout(resource, timeoutMs = 1800, headers = {}) {
	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), timeoutMs);
	try {
		const response = await fetch(resource, {
			signal: controller.signal,
			headers: {
				'User-Agent': 'PhawseAPI/3.0',
				...headers
			}
		});

		if (!response.ok) {
			// Host and status only: the address can contain an API key.
			console.warn(`Source ${new URL(resource).hostname} answered ${response.status}`);
			return null;
		}
		return await response.json();
	} catch {
		return null;
	} finally {
		clearTimeout(timeout);
	}
}

function toResult({ categoryInfo, sourceTag, sourceName, url, nsfw }) {
	if (!url || typeof url !== 'string') return null;
	if (!url.startsWith('http')) return null;

	return {
		category: categoryInfo.requested,
		canonical_category: categoryInfo.canonical,
		family_aliases: categoryInfo.aliases,
		nsfw,
		url: `https://api.phawse.lol/proxy/${encodeURIComponent(url)}`,
		original_url: url,
		source: sourceName,
		source_tag: sourceTag
	};
}

async function fromNekosBest(sourceTag, categoryInfo, nsfw) {
	if (nsfw) return null;
	const data = await fetchJsonWithTimeout(`https://nekos.best/api/v2/${sourceTag}`);
	const url = data?.results?.[0]?.url;
	if (!url) return null;
	if (allowsImageForSfwCategory(categoryInfo, sourceTag)) {
		if (!isLikelyImageOrGifUrl(url)) return null;
	} else if (!isLikelyGifUrl(url)) {
		return null;
	}
	return toResult({ categoryInfo, sourceTag, sourceName: 'nekos.best', url, nsfw: false });
}

async function fromNekosLife(sourceTag, categoryInfo, nsfw) {
	if (nsfw) return null;
	const data = await fetchJsonWithTimeout(`https://nekos.life/api/v2/img/${encodeURIComponent(sourceTag)}`);
	const url = data?.url;
	if (!url) return null;
	if (allowsImageForSfwCategory(categoryInfo, sourceTag)) {
		if (!isLikelyImageOrGifUrl(url)) return null;
	} else if (!isLikelyGifUrl(url)) {
		return null;
	}
	return toResult({ categoryInfo, sourceTag, sourceName: 'nekos.life', url, nsfw });
}

async function fromKawaiiRed(sourceTag, categoryInfo, nsfw, env) {
	if (nsfw) return null;
	const token = env?.KAWAII_API_TOKEN || 'anonymous';
	const data = await fetchJsonWithTimeout(`https://kawaii.red/api/gif/${encodeURIComponent(sourceTag)}?token=${encodeURIComponent(token)}`);
	const url = data?.response || data?.url;
	if (!url || !String(url).toLowerCase().endsWith('.gif')) return null;
	return toResult({ categoryInfo, sourceTag, sourceName: 'kawaii.red', url, nsfw: false });
}

async function fromOtakuGif(sourceTag, categoryInfo, nsfw) {
	if (nsfw) return null;
	const data = await fetchJsonWithTimeout(`https://api.otakugifs.xyz/gif?reaction=${encodeURIComponent(sourceTag)}`);
	const url = data?.url || data?.gif || data?.image;
	if (!url || !isLikelyGifUrl(url)) return null;
	return toResult({ categoryInfo, sourceTag, sourceName: 'otakugifs.xyz', url, nsfw: false });
}

async function fromPurrBot(sourceTag, categoryInfo, nsfw) {
	if (nsfw) return null;
	const type = ['holo', 'senko', 'shiro', 'kitsune'].includes(sourceTag) ? 'img' : 'gif';
	const data = await fetchJsonWithTimeout(`https://api.purrbot.site/v2/img/sfw/${encodeURIComponent(sourceTag)}/${type}`);
	const url = data?.link;
	if (data?.error || !(type === 'img' ? isLikelyImageOrGifUrl(url) : isLikelyGifUrl(url))) return null;
	return toResult({ categoryInfo, sourceTag, sourceName: 'purrbot.site', url, nsfw: false });
}

async function fromGifukai(sourceTag, categoryInfo, nsfw) {
	if (nsfw) return null;
	const data = await fetchJsonWithTimeout(`https://api.gifukai.com/v1/${encodeURIComponent(sourceTag)}`);
	const url = data?.url;
	if (!isLikelyGifUrl(url)) return null;
	return toResult({ categoryInfo, sourceTag, sourceName: 'gifukai.com', url, nsfw: false });
}

// A few suggestive posts are rated "general" by mistake.
const SUGGESTIVE_WORDS = new Set([
	'nude', 'naked', 'nipples', 'topless', 'bottomless', 'panties', 'pantyshot', 'underwear', 'lingerie', 'bra', 'bikini',
	'upskirt', 'groping', 'cleavage', 'bondage', 'sex', 'sexually', 'ass', 'fetish'
]);

function isSuggestiveTag(tag) {
	return tag.split(/[^a-z0-9]+/).some(word => SUGGESTIVE_WORDS.has(word));
}

async function fromSafebooru(sourceTag, categoryInfo, nsfw) {
	if (nsfw) return null;
	const params = new URLSearchParams({
		page: 'dapi',
		s: 'post',
		q: 'index',
		// "general" is the strictest rating: it leaves out sensitive and questionable posts.
		tags: `${sourceTag} animated_gif rating:general sort:random`,
		json: '1',
		limit: '100'
	});
	const data = await fetchJsonWithTimeout(`https://safebooru.org/index.php?${params}`, 3000);
	const results = [];

	for (const post of Array.isArray(data) ? data : []) {
		if (post?.rating !== 'general' || !passesNsfwAgeCheck(post?.tags)) continue;
		if (toTagList(post.tags).some(isSuggestiveTag)) continue;
		if (!isAnimePost(post.tags, post.source, false) || !isLikelyGifUrl(post?.file_url)) continue;
		results.push(toResult({ categoryInfo, sourceTag, sourceName: 'safebooru.org', url: post.file_url, nsfw: false }));
	}

	return results;
}

async function fromKlipy(sourceTag, categoryInfo, nsfw, env) {
	if (nsfw) return null;
	const key = env?.KLIPY_API_KEY;
	if (!key) return null;

	const params = new URLSearchParams({
		q: `anime ${sourceTag}`,
		per_page: '50',
		content_filter: 'high',
		format_filter: 'gif',
		customer_id: 'phawse-api'
	});
	const data = await fetchJsonWithTimeout(`https://api.klipy.com/api/v1/${encodeURIComponent(key)}/gifs/search?${params}`, 3000);
	const items = Array.isArray(data?.data?.data) ? data.data.data : [];
	const results = [];

	for (const item of items) {
		// KLIPY is a general GIF site: keep only results labelled as anime and as this category.
		const words = [item?.title, item?.slug, ...(Array.isArray(item?.tags) ? item.tags : [])]
			.join(' ').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
		if (!words.some(word => ['anime', 'manga'].includes(word)) || words.some(isNonAnimeTag)) continue;
		if (!words.some(word => categoryInfo.aliases.includes(word))) continue;
		const url = item?.file?.md?.gif?.url || item?.file?.hd?.gif?.url;
		if (!isLikelyGifUrl(url)) continue;
		results.push(toResult({ categoryInfo, sourceTag, sourceName: 'klipy.com', url, nsfw: false }));
	}

	return results;
}

async function fromGiphy(sourceTag, categoryInfo, nsfw, env) {
	if (nsfw) return null;
	const key = env?.GIPHY_API_KEY;
	if (!key) return null;

	const params = new URLSearchParams({
		api_key: key,
		q: `anime ${sourceTag} reaction`,
		rating: 'g',
		limit: '50'
	});
	const data = await fetchJsonWithTimeout(`https://api.giphy.com/v1/gifs/search?${params}`);
	const items = shuffleArray(Array.isArray(data?.data) ? data.data : []);

	const results = [];
	for (const item of items) {
		const url = item?.images?.original?.url;
		const tags = Array.isArray(item?.tags) ? item.tags.join(' ') : '';
		const text = `${item?.title || ''} ${item?.alt_text || ''} ${item?.slug || ''} ${tags}`;
		if (!url || !isLikelyGifUrl(url)) continue;
		if (!categoryFamilyIncludes(categoryInfo, `${text} ${sourceTag}`)) continue;
		results.push(toResult({ categoryInfo, sourceTag, sourceName: 'giphy', url, nsfw: false }));
	}

	return results;
}

function uniqueTags(values) {
	const seen = new Set();
	const unique = [];

	for (const value of values) {
		const sourceTag = String(value || '').trim().toLowerCase();
		if (!sourceTag) continue;

		const key = normalizeCategory(sourceTag);
		if (!key || seen.has(key)) continue;

		seen.add(key);
		unique.push(sourceTag);
	}

	return unique;
}

function shuffleArray(values) {
	const copy = [...values];
	for (let index = copy.length - 1; index > 0; index--) {
		const randomIndex = Math.floor(Math.random() * (index + 1));
		const temp = copy[index];
		copy[index] = copy[randomIndex];
		copy[randomIndex] = temp;
	}
	return copy;
}

function buildProviderPlan(categoryInfo, nsfw) {
	const map = nsfw ? NSFW_PROVIDER_MAP : SFW_PROVIDER_MAP;
	const plans = [];

	for (const [provider, cfg] of Object.entries(map)) {
		const sourceTags = [];
		const mapped = cfg.canonicalToSource[categoryInfo.canonical];
		const canonicalTag = Array.isArray(mapped) ? shuffleArray(mapped)[0] : mapped;
		if (canonicalTag) sourceTags.push(canonicalTag);

		if (cfg.supportsAliasTags) {
			for (const alias of categoryInfo.aliases) {
				if (!cfg.supportedTags || cfg.supportedTags.includes(alias)) {
					sourceTags.push(alias);
				}
			}
		} else if (cfg.supportedTags && cfg.supportedTags.includes(categoryInfo.canonical)) {
			sourceTags.push(categoryInfo.canonical);
		}

		for (const sourceTag of uniqueTags(sourceTags)) {
			plans.push({ provider, sourceTag });
		}
	}

	return plans;
}

async function runProvider(provider, sourceTag, categoryInfo, nsfw, env) {
	switch (provider) {
	case 'nekosbest':
		return fromNekosBest(sourceTag, categoryInfo, nsfw);
	case 'nekoslife':
		return fromNekosLife(sourceTag, categoryInfo, nsfw);
	case 'kawaiired':
		return fromKawaiiRed(sourceTag, categoryInfo, nsfw, env);
	case 'otakugif':
		return fromOtakuGif(sourceTag, categoryInfo, nsfw);
	case 'purrbot':
		return fromPurrBot(sourceTag, categoryInfo, nsfw);
	case 'gifukai':
		return fromGifukai(sourceTag, categoryInfo, nsfw);
	case 'safebooru':
		return fromSafebooru(sourceTag, categoryInfo, nsfw);
	case 'klipy':
		return fromKlipy(sourceTag, categoryInfo, nsfw, env);
	case 'giphy':
		return fromGiphy(sourceTag, categoryInfo, nsfw, env);
	case 'donmai':
		return fromDonmai(sourceTag, categoryInfo, nsfw);
	case 'e621':
		return fromE621(sourceTag, categoryInfo, nsfw, env);
	case 'xbooru':
		return fromAnimatedBooru('xbooru.com', sourceTag, categoryInfo, nsfw);
	case 'tbib':
		return fromAnimatedBooru('tbib.org', sourceTag, categoryInfo, nsfw);
	case 'nekosapi':
		return fromNekosApi(sourceTag, categoryInfo, nsfw);
	case 'yandere':
		return fromYandere(sourceTag, categoryInfo, nsfw, env);
	case 'konachan':
		return fromKonachan(sourceTag, categoryInfo, nsfw);
	case 'rule34':
		return fromRule34(sourceTag, categoryInfo, nsfw, env);
	case 'gelbooru':
		return fromGelbooru(sourceTag, categoryInfo, nsfw, env);
	default:
		return null;
	}
}

async function fromDonmai(sourceTag, categoryInfo, nsfw) {
	const rawTag = String(sourceTag || '').trim();
	if (!rawTag) return null;

	let queryTags = rawTag;
	if (nsfw) {
		// Excluding the blocked tags here would exceed the tag limit, so they are filtered out of the results below.
		queryTags += ' rating:explicit';
		if (!isImageHeavyTag(categoryInfo.canonical)) {
			// Popular tags can time out on Danbooru. Adding "animated" uses the second tag slot and is much faster.
			if (!rawTag.includes(' ')) queryTags += ' animated';
			queryTags += ' filetype:gif';
		}
	} else {
		queryTags += ' rating:safe';
	}

	const endpoint = `https://danbooru.donmai.us/posts.json?tags=${encodeURIComponent(queryTags)}&limit=100`;
	const data = await fetchJsonWithTimeout(endpoint, 5000);
	const posts = Array.isArray(data) ? data : [];
	if (!posts.length) return null;

	const candidates = shuffleArray(posts);
	const results = [];
	for (const post of candidates) {
		const fileUrl = post?.file_url || post?.large_file_url || post?.preview_file_url || post?.source || null;
		if (!fileUrl || typeof fileUrl !== 'string' || !fileUrl.startsWith('http')) continue;

		if (nsfw) {
			if (post?.rating !== 'e' || !passesNsfwAgeCheck(post?.tag_string)) continue;
			if (!isAnimePost(post.tag_string, post.source, false)) continue;
			// For image-heavy tags, allow static images too
			if (isImageHeavyTag(categoryInfo.canonical)) {
				if (!isLikelyImageOrGifUrl(fileUrl)) continue;
			} else {
				if (!isLikelyGifUrl(fileUrl)) continue;
			}
		} else {
			if (allowsImageForSfwCategory(categoryInfo, sourceTag)) {
				if (!isLikelyImageOrGifUrl(fileUrl)) continue;
			} else if (!isLikelyGifUrl(fileUrl)) {
				continue;
			}
		}

		results.push(toResult({ categoryInfo, sourceTag, sourceName: 'donmai', url: fileUrl, nsfw }));
	}

	return results;
}

async function fromE621(sourceTag, categoryInfo, nsfw, env) {
	if (!nsfw) return null;
	const username = String(env?.E621_USERNAME || '').trim();
	if (!username || Date.now() - lastE621RequestAt < 1000) return null;
	lastE621RequestAt = Date.now();

	const blockedTags = [...BLOCKED_NSFW_AGE_TAGS].map(tag => `-${tag}`);
	const params = new URLSearchParams({
		tags: [sourceTag, 'rating:explicit', 'filetype:gif', ...blockedTags].join(' '),
		limit: '20'
	});
	const data = await fetchJsonWithTimeout(
		`https://e621.net/posts.json?${params}`,
		3000,
		{ 'User-Agent': `PhawseAPI/3.0 (by ${username})` }
	);
	const posts = Array.isArray(data) ? data : [];

	const results = [];
	for (const post of shuffleArray(posts)) {
		if (post?.rating !== 'e' || !passesNsfwAgeCheck(post?.tags)) continue;
		const file = post?.files?.meta || post?.file || {};
		const extension = file.ext || post?.file_ext;
		const md5 = file.md5 || post?.md5;
		if (extension !== 'gif') continue;

		let fileUrl = post?.files?.original?.url || post?.file?.url || post?.file_url;
		if (!fileUrl && /^[a-f0-9]{32}$/i.test(md5 || '')) {
			fileUrl = `https://static1.e621.net/data/${md5.slice(0, 2)}/${md5.slice(2, 4)}/${md5}.${extension}`;
		}
		if (!isLikelyGifUrl(fileUrl)) continue;

		results.push(toResult({ categoryInfo, sourceTag, sourceName: 'e621.net', url: fileUrl, nsfw: true }));
	}

	return results;
}

async function fromAnimatedBooru(host, sourceTag, categoryInfo, nsfw) {
	if (!nsfw) return null;
	// Without animated_gif, only a few of the newest 100 posts are GIFs, so the same ones repeat.
	const gifTag = isImageHeavyTag(categoryInfo.canonical) ? [] : ['animated_gif'];
	const queryTags = [sourceTag, ...gifTag, 'rating:explicit', 'sort:random', ...[...BLOCKED_NSFW_AGE_TAGS].map(tag => `-${tag}`)].join(' ');
	const params = new URLSearchParams({
		page: 'dapi',
		s: 'post',
		q: 'index',
		tags: queryTags,
		json: '1',
		limit: '100'
	});
	const data = await fetchJsonWithTimeout(`https://${host}/index.php?${params}`, 3000);
	const posts = Array.isArray(data) ? data : [];

	const results = [];
	for (const post of shuffleArray(posts)) {
		if (post?.rating !== 'explicit' || !passesNsfwAgeCheck(post?.tags)) continue;
		if (!isAnimePost(post.tags, post.source, true) || !fitsCategory(post.tags, categoryInfo.canonical)) continue;
		const fileUrl = post?.file_url || post?.sample_url || null;
		if (!fileUrl || typeof fileUrl !== 'string' || !fileUrl.startsWith('http')) continue;
		if (isImageHeavyTag(categoryInfo.canonical)) {
			if (!isLikelyImageOrGifUrl(fileUrl)) continue;
		} else if (!isLikelyGifUrl(fileUrl)) {
			continue;
		}
		results.push(toResult({ categoryInfo, sourceTag, sourceName: host, url: fileUrl, nsfw: true }));
	}

	return results;
}

async function fromNekosApi(sourceTag, categoryInfo, nsfw) {
	if (!nsfw) return null;

	const params = new URLSearchParams({
		limit: '20',
		tags: sourceTag,
		rating: 'explicit',
		without_tags: [...BLOCKED_NSFW_AGE_TAGS].join(',')
	});
	const data = await fetchJsonWithTimeout(`https://api.nekosapi.com/v4/images/random?${params}`, 3000);
	const items = Array.isArray(data) ? data : [];

	const results = [];
	for (const item of shuffleArray(items)) {
		const tags = Array.isArray(item?.tags) ? item.tags : [];
		if (item?.rating !== 'explicit' || !passesNsfwAgeCheck(tags)) continue;
		if (!tags.some(tag => normalizeCategory(tag) === normalizeCategory(sourceTag))) continue;
		if (!isLikelyImageOrGifUrl(item?.url)) continue;

		results.push(toResult({ categoryInfo, sourceTag, sourceName: 'nekosapi.com', url: item.url, nsfw: true }));
	}

	return results;
}

async function fromYandere(sourceTag, categoryInfo, nsfw, env) {
	const rawTag = String(sourceTag || '').trim();
	if (!rawTag) return null;

	let queryTags = rawTag;
	if (nsfw) {
		queryTags += ' -rating:safe';
	} else {
		queryTags += ' rating:safe';
	}

	const endpoint = `https://yande.re/post.json?tags=${encodeURIComponent(queryTags)}&limit=100`;
	const data = await fetchJsonWithTimeout(endpoint, 3000);
	const posts = Array.isArray(data) ? data : [];
	if (!posts.length) return null;

	const candidates = shuffleArray(posts);
	const results = [];
	for (const post of candidates) {
		if (nsfw && !passesNsfwAgeCheck(post?.tags)) continue;
		const fileUrl = post?.file_url || post?.jpeg_url || post?.sample_url || null;
		if (!fileUrl || typeof fileUrl !== 'string' || !fileUrl.startsWith('http')) continue;

		if (nsfw) {
			if (!isLikelyImageOrGifUrl(fileUrl)) continue;
		} else {
			if (allowsImageForSfwCategory(categoryInfo, sourceTag)) {
				if (!isLikelyImageOrGifUrl(fileUrl)) continue;
			} else if (!isLikelyGifUrl(fileUrl)) {
				continue;
			}
		}

		results.push(toResult({ categoryInfo, sourceTag, sourceName: 'yande.re', url: fileUrl, nsfw }));
	}

	return results;
}

async function fromKonachan(sourceTag, categoryInfo, nsfw) {
	const rawTag = String(sourceTag || '').trim();
	if (!rawTag) return null;

	let queryTags = rawTag;
	if (nsfw) {
		queryTags += ' -rating:safe';
	} else {
		queryTags += ' rating:safe';
	}

	const endpoint = `https://konachan.com/post.json?tags=${encodeURIComponent(queryTags)}&limit=100`;
	const data = await fetchJsonWithTimeout(endpoint, 3000);
	const posts = Array.isArray(data) ? data : [];
	if (!posts.length) return null;

	const candidates = shuffleArray(posts);
	const results = [];
	for (const post of candidates) {
		if (nsfw && !passesNsfwAgeCheck(post?.tags)) continue;
		const fileUrl = post?.file_url || post?.jpeg_url || post?.sample_url || null;
		if (!fileUrl || typeof fileUrl !== 'string' || !fileUrl.startsWith('http')) continue;

		if (nsfw) {
			if (!isLikelyImageOrGifUrl(fileUrl)) continue;
		} else {
			if (allowsImageForSfwCategory(categoryInfo, sourceTag)) {
				if (!isLikelyImageOrGifUrl(fileUrl)) continue;
			} else if (!isLikelyGifUrl(fileUrl)) {
				continue;
			}
		}

		results.push(toResult({ categoryInfo, sourceTag, sourceName: 'konachan.com', url: fileUrl, nsfw }));
	}

	return results;
}

async function fromRule34(sourceTag, categoryInfo, nsfw, env) {
	const rawTag = String(sourceTag || '').trim();
	if (!rawTag) return null;

	// Get API credentials from environment variables
	const userId = env?.RULE34_USER_ID;
	const apiKey = env?.RULE34_API_KEY;
	
	// If no credentials, skip this provider
	if (!userId || !apiKey) return null;

	const queryTags = `${rawTag} sort:random`;
	let endpoint = `https://api.rule34.xxx/index.php?page=dapi&s=post&q=index&tags=${encodeURIComponent(queryTags)}&json=1&limit=100`;
	// Add authentication parameters
	endpoint += `&user_id=${encodeURIComponent(userId)}&api_key=${encodeURIComponent(apiKey)}`;
	
	const data = await fetchJsonWithTimeout(endpoint, 3000);
	const posts = Array.isArray(data) ? data : [];
	if (!posts.length) return null;

	const candidates = shuffleArray(posts);
	const results = [];
	for (const post of candidates) {
		if (!passesNsfwAgeCheck(post?.tags)) continue;
		if (!isAnimePost(post.tags, post.source, true)) continue;
		const fileUrl = post?.file_url || post?.sample?.url || post?.preview?.url || null;
		if (!fileUrl || typeof fileUrl !== 'string' || !fileUrl.startsWith('http')) continue;

		if (isImageHeavyTag(categoryInfo.canonical)) {
			if (!isLikelyImageOrGifUrl(fileUrl)) continue;
		} else {
			if (!isLikelyGifUrl(fileUrl)) continue;
		}

		results.push(toResult({ categoryInfo, sourceTag, sourceName: 'rule34.xxx', url: fileUrl, nsfw: true }));
	}

	return results;
}

async function fromGelbooru(sourceTag, categoryInfo, nsfw, env) {
	const rawTag = String(sourceTag || '').trim();
	if (!rawTag) return null;
	const userId = env?.GELBOORU_USER_ID;
	const apiKey = env?.GELBOORU_API_KEY;
	if (!userId || !apiKey) return null;

	const gifTag = isImageHeavyTag(categoryInfo.canonical) ? [] : ['animated_gif'];
	const queryTags = [rawTag, ...gifTag, 'rating:explicit', 'sort:random'].join(' ');
	const params = new URLSearchParams({
		page: 'dapi',
		s: 'post',
		q: 'index',
		tags: queryTags,
		json: '1',
		limit: '100',
		user_id: userId,
		api_key: apiKey
	});
	const endpoint = `https://gelbooru.com/index.php?${params}`;
	const data = await fetchJsonWithTimeout(endpoint, 3000);
	const posts = Array.isArray(data) ? data : Array.isArray(data?.post) ? data.post : [];
	if (!posts.length) return null;

	const candidates = shuffleArray(posts);
	const results = [];
	for (const post of candidates) {
		if (post?.rating !== 'explicit' || !passesNsfwAgeCheck(post?.tags)) continue;
		if (!isAnimePost(post.tags, post.source, false) || !fitsCategory(post.tags, categoryInfo.canonical)) continue;
		const fileUrl = post?.file_url || post?.sample?.url || post?.preview?.url || null;
		if (!fileUrl || typeof fileUrl !== 'string' || !fileUrl.startsWith('http')) continue;

		if (isImageHeavyTag(categoryInfo.canonical)) {
			if (!isLikelyImageOrGifUrl(fileUrl)) continue;
		} else {
			if (!isLikelyGifUrl(fileUrl)) continue;
		}

		results.push(toResult({ categoryInfo, sourceTag, sourceName: 'gelbooru.com', url: fileUrl, nsfw: true }));
	}

	return results;
}

// Results that already passed every check are kept for a while, so most requests need no upstream call.
// Change POOL_VERSION whenever the filters change, so that results checked by older rules are dropped.
const POOL_VERSION = 'v3';
const POOL_TTL_MS = 30 * 60 * 1000;
const POOL_MAX = 60;
const POOL_LOW = 15;
const POOL_MAX_PER_PROVIDER = 15;
const PARALLEL_PROVIDERS = 3;
const pools = new Map();
const SFW_REFILL_CALLS = 6;
const SFW_MAX_PER_CALL = 3;
const REFILL_LOCK_MS = 20 * 1000;
const refillStarted = new Map();

function poolCacheRequest(key) {
	return new Request(`https://api.phawse.lol/__pool/${POOL_VERSION}/${key}`);
}

async function queryProvider(item, categoryInfo, nsfw, env) {
	try {
		const found = await runProvider(item.provider, item.sourceTag, categoryInfo, nsfw, env);
		return (Array.isArray(found) ? found : [found]).filter(Boolean);
	} catch {
		return [];
	}
}

function addToPool(key, results) {
	const pool = pools.get(key) || { items: [], expires: 0 };
	if (pool.expires <= Date.now()) {
		pool.items = [];
		pool.expires = Date.now() + POOL_TTL_MS;
	}
	const known = new Set(pool.items.map(item => item.original_url));
	const fresh = results.filter(item => !known.has(item.original_url));
	pool.items = shuffleArray([...pool.items, ...fresh]).slice(0, POOL_MAX);
	pools.set(key, pool);
	return pool;
}

async function loadPool(key) {
	const pool = pools.get(key);
	// An empty pool must not reload the shared copy: it would hand out the same results again.
	if (pool && pool.expires > Date.now()) return pool;

	try {
		const cached = await caches.default.match(poolCacheRequest(key));
		if (cached) return addToPool(key, await cached.json());
	} catch {
		// No shared cache here (for example in local development).
	}
	return null;
}

async function storeResults(key, lists) {
	// Most SFW sources give one GIF per call, so a source that returns a whole page must not crowd them out.
	const limit = key.startsWith('sfw/') && lists.length > 1 ? SFW_MAX_PER_CALL : POOL_MAX_PER_PROVIDER;
	const results = lists.flatMap(list => shuffleArray(list).slice(0, limit));
	if (!results.length) return;

	const pool = addToPool(key, results);
	try {
		await caches.default.put(poolCacheRequest(key), new Response(JSON.stringify(pool.items), {
			headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${POOL_TTL_MS / 1000}` }
		}));
	} catch {
		// The copy in memory still works without the shared cache.
	}
}

async function refillPool(key, categoryInfo, nsfw, env) {
	// Time-based, so a refill that the platform stops halfway cannot block later ones.
	if (Date.now() - (refillStarted.get(key) || 0) < REFILL_LOCK_MS) return;
	refillStarted.set(key, Date.now());
	const all = shuffleArray(buildProviderPlan(categoryInfo, nsfw));
	// Most SFW sources return one random GIF per call, so ask several times. NSFW sources return a full page.
	const plan = nsfw
		? all.slice(0, PARALLEL_PROVIDERS)
		: Array.from({ length: SFW_REFILL_CALLS }, (_, index) => all[index % all.length])
			.filter((item, index) => index < all.length || !['safebooru', 'klipy', 'giphy', 'konachan'].includes(item.provider));
	await storeResults(key, await Promise.all(plan.map(item => queryProvider(item, categoryInfo, nsfw, env))));
	refillStarted.delete(key);
}

// Asks a few providers at once and returns the first usable answer. The rest goes into the pool.
async function firstLiveResult(key, categoryInfo, nsfw, env, ctx) {
	const shuffled = shuffleArray(buildProviderPlan(categoryInfo, nsfw));
	// These have GIFs for almost every NSFW category, so asking them first avoids waiting on empty answers.
	const reliable = item => ['xbooru', 'tbib', 'rule34'].includes(item.provider);
	const plan = [...shuffled.filter(reliable), ...shuffled.filter(item => !reliable(item))];
	for (let start = 0; start < plan.length; start += PARALLEL_PROVIDERS) {
		const batch = plan.slice(start, start + PARALLEL_PROVIDERS).map(item => queryProvider(item, categoryInfo, nsfw, env));
		let winner;
		try {
			winner = await Promise.any(batch.map(async pending => {
				const found = await pending;
				if (!found.length) throw new Error('No result');
				return shuffleArray(found)[0];
			}));
		} catch {
			continue;
		}

		const store = Promise.all(batch).then(lists => storeResults(key, lists.map(list => list.filter(item => item !== winner))));
		if (ctx?.waitUntil) {
			ctx.waitUntil(store);
			if (!nsfw) ctx.waitUntil(refillPool(key, categoryInfo, nsfw, env));
		}
		return winner;
	}
	return null;
}

async function resolveGif(categoryInfo, nsfw, env, ctx) {
	if (!buildProviderPlan(categoryInfo, nsfw).length) return null;

	const key = `${nsfw ? 'nsfw' : 'sfw'}/${categoryInfo.canonical}`;
	const pool = await loadPool(key);
	// Each pooled result is used once, so the same GIF does not come back until the pool is refilled.
	const pooled = pool?.items.pop();
	if (pooled && pool.items.length < POOL_LOW && ctx?.waitUntil) {
		ctx.waitUntil(refillPool(key, categoryInfo, nsfw, env));
	}

	const result = pooled || await firstLiveResult(key, categoryInfo, nsfw, env, ctx);
	return result && { ...result, category: categoryInfo.requested };
}

async function handleProxy(encodedUrl) {
	try {
		const targetUrl = decodeURIComponent(encodedUrl);
		const response = await fetch(targetUrl, {
			headers: {
				'User-Agent': 'PhawseAPI/3.0',
				Referer: new URL(targetUrl).origin
			}
		});

		if (!response.ok) {
			return new Response('Failed to fetch image', {
				status: 502,
				headers: CORS_HEADERS
			});
		}

		const contentType = response.headers.get('content-type') || 'image/gif';

		// Pass the file through as it arrives instead of waiting for all of it.
		return new Response(response.body, {
			headers: {
				...CORS_HEADERS,
				'Content-Type': contentType,
				'Cache-Control': 'public, max-age=31536000'
			}
		});
	} catch (error) {
		return new Response(`Proxy error: ${error.message}`, {
			status: 500,
			headers: CORS_HEADERS
		});
	}
}

async function handleGifRequest(rawCategory, nsfw, env, ctx) {
	const categoryInfo = resolveCategory(rawCategory);
	if (!categoryInfo) {
		return jsonResponse({ error: 'Invalid category' }, 400);
	}

	const result = await resolveGif(categoryInfo, nsfw, env, ctx);
	if (!result) {
		return jsonResponse({
			error: 'No gif found for this exact category family',
			category: categoryInfo.requested,
			canonical_category: categoryInfo.canonical,
			strict: true
		}, 404);
	}

	return jsonResponse(result);
}

async function handleSearch(url, env, ctx) {
	const query = url.searchParams.get('q') || '';
	const nsfw = url.searchParams.get('nsfw') === 'true';
	const categoryInfo = resolveCategory(query);

	if (!categoryInfo) {
		return jsonResponse({ error: 'Missing query parameter q' }, 400);
	}

	const result = await resolveGif(categoryInfo, nsfw, env, ctx);
	const results = result ? [result] : [];

	return jsonResponse({
		query,
		canonical_category: categoryInfo.canonical,
		strict: true,
		count: results.length,
		results
	});
}

function handleSchema() {
	return jsonResponse({
		name: 'Phawse GIF API Revamp',
		version: '3.0.0',
		strict_category_families: true,
		routes: {
			'/gif/{category}': 'Strict family-matched SFW media (GIF; neko/waifu can be image or GIF)',
			'/sfw/{category}': 'Alias of /gif/{category}',
			'/nsfw/{category}': 'Strict family-matched NSFW gif',
			'/search?q={category}': 'Strict family search (SFW by default)',
			'/sfw/search?q={category}': 'Alias of /search with SFW mode',
			'/nsfw/search?q={category}': 'Strict family search in NSFW mode',
			'/resolve?category={value}': 'See category normalization + family',
			'/batch?categories=a,b,c': 'Fetch many strict category gifs (SFW by default)',
			'/sfw/batch?categories=a,b,c': 'Alias of /batch with SFW mode',
			'/nsfw/batch?categories=a,b,c': 'Fetch many strict category gifs in NSFW mode',
			'/sources': 'List provider capabilities',
			'/schema': 'API schema'
		},
		families: CATEGORY_FAMILIES
	});
}

async function handleHomePage(request, env) {
	if (env.ASSETS && typeof env.ASSETS.fetch === 'function') {
		const assetUrl = new URL(request.url);
		assetUrl.pathname = '/index.html';
		const assetResponse = await env.ASSETS.fetch(new Request(assetUrl.toString(), request));
		const headers = new Headers(assetResponse.headers);
		headers.set('Cache-Control', 'no-cache, no-store, must-revalidate');
		headers.set('Pragma', 'no-cache');
		headers.set('Expires', '0');
		for (const [key, value] of Object.entries(CORS_HEADERS)) {
			headers.set(key, value);
		}
		return new Response(assetResponse.body, {
			status: assetResponse.status,
			statusText: assetResponse.statusText,
			headers
		});
	}

	return new Response('Home page asset binding is not configured.', {
		status: 500,
		headers: {
			'Content-Type': 'text/plain; charset=utf-8',
			...CORS_HEADERS
		}
	});
}

function handleSources() {
	return jsonResponse({
		sfw: SFW_PROVIDER_MAP,
		nsfw: NSFW_PROVIDER_MAP
	});
}

function handleResolve(url) {
	const raw = url.searchParams.get('category') || '';
	const info = resolveCategory(raw);
	if (!info) return jsonResponse({ error: 'Missing category param' }, 400);
	return jsonResponse({
		input: raw,
		normalized: info.requested,
		canonical: info.canonical,
		aliases: info.aliases,
		strict: true
	});
}

async function handleBatch(url, env, ctx) {
	const raw = url.searchParams.get('categories') || '';
	const nsfw = url.searchParams.get('nsfw') === 'true';
	const categories = raw.split(',').map(value => value.trim()).filter(Boolean).slice(0, 10);

	if (categories.length === 0) {
		return jsonResponse({ error: 'Missing categories query param' }, 400);
	}

	// Background refills for many categories at once could exceed the Workers limit on calls per request.
	const refillCtx = categories.length <= 3 ? ctx : undefined;
	const results = await Promise.all(categories.map(async category => {
		const info = resolveCategory(category);
		return {
			category,
			canonical_category: info?.canonical || null,
			result: info ? await resolveGif(info, nsfw, env, refillCtx) : null
		};
	}));

	return jsonResponse({
		count: results.length,
		strict: true,
		results
	});
}

export default {
	async fetch(request, env, ctx) {
		const url = new URL(request.url);

		if (request.method === 'OPTIONS') {
			return new Response(null, { headers: CORS_HEADERS });
		}

		const pathParts = url.pathname.split('/').filter(Boolean);
		const route = pathParts[0] || '';
		const scopeRoute = route === 'sfw' || route === 'nsfw';
		const scopedNsfw = route === 'nsfw';
		const scopedCommand = scopeRoute ? (pathParts[1] || '') : route;

		if (route === 'proxy' && pathParts[1]) {
			return handleProxy(pathParts.slice(1).join('/'));
		}

		if ((route === 'gif' && pathParts[1]) || (route === 'sfw' && pathParts[1] && pathParts[1] !== 'search' && pathParts[1] !== 'batch')) {
			return handleGifRequest(pathParts[1], false, env, ctx);
		}

		if (route === 'nsfw' && pathParts[1]) {
			if (pathParts[1] === 'search' || pathParts[1] === 'batch') {
				// handled by scoped command routing below
			} else {
			return handleGifRequest(pathParts[1], true, env, ctx);
			}
		}

		if ((scopeRoute && scopedCommand === 'search') || route === 'search') {
			if (scopeRoute) {
				url.searchParams.set('nsfw', scopedNsfw ? 'true' : 'false');
			}
			return handleSearch(url, env, ctx);
		}

		if ((scopeRoute && scopedCommand === 'batch') || route === 'batch') {
			if (scopeRoute) {
				url.searchParams.set('nsfw', scopedNsfw ? 'true' : 'false');
			}
			return handleBatch(url, env, ctx);
		}

		if (route === 'resolve') {
			return handleResolve(url);
		}

		if (route === 'sources') {
			return handleSources();
		}

		if (route === 'schema') {
			return handleSchema();
		}

		if (route === '' || route === 'index.html') {
			return handleHomePage(request, env);
		}

		return jsonResponse({ error: 'Not found' }, 404);
	}
};
