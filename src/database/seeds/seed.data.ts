import { BlogPostStatus } from '../../enums';

export interface SeedCategory {
	name: string;
	description: string;
	image?: string;
	subcategories: Array<{
		name: string;
		description: string;
		image?: string;
	}>;
}

export interface SeedProduct {
	name: string;
	categoryName: string;
	subcategoryName: string;
	price: number;
	stock: number;
	description: string;
	isFeatured: boolean;
	rating: number;
	reviewCount: number;
	specifications: Record<string, unknown>;
	images?: Array<{
		url: string;
		publicId: string;
		alt?: string;
		order: number;
	}>;
}

export const SEED_CATEGORIES: SeedCategory[] = [
	{
		name: 'Guitars',
		description:
			'Explore electric, acoustic, and classical guitars from world-renowned brands.',
		subcategories: [
			{
				name: 'Electric Guitars',
				description:
					'Solid body, hollow body, and semi-hollow electric guitars.',
			},
			{
				name: 'Acoustic Guitars',
				description:
					'Steel-string acoustic guitars with premium tone woods.',
			},
			{
				name: 'Classical Guitars',
				description: 'Traditional nylon-string acoustic guitars.',
			},
		],
	},
	{
		name: 'Bass Guitars',
		description:
			'4-string, 5-string, and fretless electric and acoustic basses.',
		subcategories: [
			{
				name: 'Electric Basses',
				description: 'Precision, Jazz, and modern active bass guitars.',
			},
			{
				name: 'Acoustic Basses',
				description:
					'Deep resonant acoustic bass guitars for unplugged sessions.',
			},
		],
	},
	{
		name: 'Keyboards & Synthesizers',
		description:
			'Pianos, analog synths, workstations, and MIDI controllers for studio and stage.',
		subcategories: [
			{
				name: 'Acoustic & Digital Pianos',
				description: 'Weighted-key stage and home digital pianos.',
			},
			{
				name: 'Synthesizers',
				description:
					'Analog, digital, and modular sound synthesis machines.',
			},
			{
				name: 'MIDI Keyboards',
				description:
					'USB and Bluetooth controllers for music production.',
			},
			{
				name: 'Workstations & Arrangers',
				description: 'Comprehensive music production keyboards.',
			},
		],
	},
	{
		name: 'Drums & Percussion',
		description:
			'Acoustic and electronic drum kits, cymbals, and hardware.',
		subcategories: [
			{
				name: 'Acoustic Drum Kits',
				description: 'Classic shell packs and full drum kits.',
			},
			{
				name: 'Electronic Drum Kits',
				description: 'Quiet, expressive mesh-head digital drum kits.',
			},
		],
	},
	{
		name: 'Amplifiers & Effects',
		description: 'Guitar and bass amplifiers, tube heads, and stompboxes.',
		subcategories: [
			{
				name: 'Guitar Amplifiers',
				description:
					'Tube, solid-state, and modeling guitar amplifiers.',
			},
			{
				name: 'Bass Amplifiers',
				description: 'High-power punchy bass combos and heads.',
			},
			{
				name: 'Effects Pedals',
				description: 'Overdrive, delay, reverb, and modulation pedals.',
			},
		],
	},
	{
		name: 'Studio & Audio Equipment',
		description:
			'Professional recording interfaces, microphones, and studio monitors.',
		subcategories: [
			{
				name: 'Audio Interfaces',
				description:
					'High-resolution USB-C and Thunderbolt interfaces.',
			},
			{
				name: 'Microphones',
				description: 'Condenser, dynamic, and ribbon microphones.',
			},
			{
				name: 'Studio Monitors',
				description: 'Accurate nearfield reference speakers.',
			},
		],
	},
	{
		name: 'Orchestral Strings',
		description: 'Violins, violas, cellos, and orchestral instruments.',
		subcategories: [
			{
				name: 'Violins',
				description: 'Handcrafted student and master acoustic violins.',
			},
			{
				name: 'Cellos',
				description: 'Warm, resonant acoustic and electric cellos.',
			},
		],
	},
	{
		name: 'Wind & Brass Instruments',
		description:
			'Saxophones, clarinets, recorders, oboes, and brass instruments.',
		subcategories: [
			{
				name: 'Saxophones',
				description: 'Alto, tenor, and soprano brass saxophones.',
			},
			{
				name: 'Clarinets',
				description:
					'Bb soprano and bass clarinets with rich wood tones.',
			},
			{
				name: 'Flutes & Recorders',
				description: 'Concert flutes, piccolos, and soprano recorders.',
			},
			{
				name: 'Oboes',
				description:
					'Conservatory system double-reed orchestral oboes.',
			},
			{
				name: 'French Horns',
				description:
					'Double horns with brilliant projection and warm timbre.',
			},
		],
	},
];

export const SEED_PRODUCTS: SeedProduct[] = [
	// 1-8: Guitars
	{
		name: 'Fender Player Stratocaster Electric Guitar',
		categoryName: 'Guitars',
		subcategoryName: 'Electric Guitars',
		price: 849.99,
		stock: 12,
		description:
			'The inspiring sound of a Stratocaster is one of the foundations of Fender. Featuring bell-like high end, punchy mids, and robust low end.',
		isFeatured: true,
		rating: 4.8,
		reviewCount: 34,
		specifications: {
			brand: 'Fender',
			bodyWood: 'Alder',
			neckWood: 'Maple',
			fingerboard: 'Pau Ferro',
			pickups: 'Player Series Alnico 5 Strat Single-Coil',
			color: '3-Color Sunburst',
			frets: 22,
		},
	},
	{
		name: 'Gibson Les Paul Standard 60s Bourbon Burst',
		categoryName: 'Guitars',
		subcategoryName: 'Electric Guitars',
		price: 2799.0,
		stock: 5,
		description:
			'The Les Paul Standard 60s returns to the classic design that made it relevant and loved across generations and genres of music.',
		isFeatured: true,
		rating: 4.9,
		reviewCount: 28,
		specifications: {
			brand: 'Gibson / Les Paul',
			bodyWood: 'Mahogany with AA Figured Maple Top',
			neckProfile: 'SlimTaper 60s',
			pickups: '60s Burstbucker',
			color: 'Bourbon Burst',
			frets: 22,
		},
	},
	{
		name: 'Ibanez Genesis Collection RG550',
		categoryName: 'Guitars',
		subcategoryName: 'Electric Guitars',
		price: 999.99,
		stock: 8,
		description:
			'Made in Japan, the RG550 is a tribute to the original 1987 RG that redefined high-performance rock and metal guitars.',
		isFeatured: false,
		rating: 4.7,
		reviewCount: 19,
		specifications: {
			brand: 'Ibanez',
			bodyWood: 'Basswood',
			neck: 'Super Wizard 5pc Maple/Walnut',
			bridge: 'Edge Tremolo',
			pickups: 'V7 / S1 / V8',
			color: 'Desert Sun Yellow',
		},
	},
	{
		name: 'PRS SE Custom 24 Charcoal Burst',
		categoryName: 'Guitars',
		subcategoryName: 'Electric Guitars',
		price: 899.0,
		stock: 10,
		description:
			'The SE Custom 24 brings the original PRS design platform to the high-quality, more affordable SE lineup of instruments.',
		isFeatured: false,
		rating: 4.8,
		reviewCount: 22,
		specifications: {
			brand: 'PRS',
			topWood: 'Maple with Flame Maple Veneer',
			backWood: 'Mahogany',
			neckShape: 'Wide Thin',
			pickups: '85/15 "S"',
			color: 'Charcoal Burst',
		},
	},
	{
		name: 'Martin D-28 Standard Dreadnought Acoustic Guitar',
		categoryName: 'Guitars',
		subcategoryName: 'Acoustic Guitars',
		price: 3199.0,
		stock: 4,
		description:
			'The dreadnought by which all others are judged. Handcrafted with East Indian rosewood and Sitka spruce.',
		isFeatured: true,
		rating: 5.0,
		reviewCount: 45,
		specifications: {
			brand: 'Martin',
			bodySize: 'D-14 Fret Dreadnought',
			topMaterial: 'Sitka Spruce',
			backAndSides: 'East Indian Rosewood',
			neckShape: 'Modified Low Oval',
		},
	},
	{
		name: 'Taylor 214ce Grand Auditorium Acoustic-Electric Guitar',
		categoryName: 'Guitars',
		subcategoryName: 'Acoustic Guitars',
		price: 1199.0,
		stock: 7,
		description:
			'Taylor signature Grand Auditorium body with solid Sitka spruce top, layered koa back and sides, and ES2 electronics.',
		isFeatured: false,
		rating: 4.8,
		reviewCount: 31,
		specifications: {
			brand: 'Taylor',
			bodyShape: 'Grand Auditorium with Venetian Cutaway',
			electronics: 'Expression System 2',
			topWood: 'Solid Sitka Spruce',
		},
	},
	{
		name: 'Yamaha CG192S Classical Nylon String Guitar',
		categoryName: 'Guitars',
		subcategoryName: 'Classical Guitars',
		price: 549.99,
		stock: 9,
		description:
			'The flagship of the CG series, offering top-level tonal clarity with a solid European spruce top and rosewood back and sides.',
		isFeatured: false,
		rating: 4.6,
		reviewCount: 14,
		specifications: {
			brand: 'Yamaha',
			topMaterial: 'Solid European Spruce',
			backAndSides: 'Rosewood',
			fingerboard: 'Ebony',
			scaleLength: '650mm',
		},
	},
	{
		name: 'Cordoba C7 SP Classical Guitar',
		categoryName: 'Guitars',
		subcategoryName: 'Classical Guitars',
		price: 629.0,
		stock: 6,
		description:
			'Handcrafted with a solid European spruce top and Indian rosewood back and sides for rich, clear traditional acoustic projection.',
		isFeatured: false,
		rating: 4.7,
		reviewCount: 18,
		specifications: {
			brand: 'Cordoba',
			topWood: 'Solid European Spruce',
			finish: 'High Gloss Polyurethane',
			neckWood: 'Mahogany',
		},
	},

	// 9-12: Amplifiers
	{
		name: 'Marshall DSL40CR 40W Valve Combo Guitar Amplifier',
		categoryName: 'Amplifiers & Effects',
		subcategoryName: 'Guitar Amplifiers',
		price: 1099.99,
		stock: 6,
		description:
			'The DSL40CR combo amp features two gain channels to produce that legendary Marshall roar with clean, crunch, and high-gain modes.',
		isFeatured: true,
		rating: 4.8,
		reviewCount: 26,
		specifications: {
			brand: 'Marshall',
			power: '40 Watts (switchable to 20W)',
			speaker: '12" Celestion V-Type',
			valves: '4 x ECC83, 2 x EL34',
			channels: 2,
		},
	},
	{
		name: 'Fender 65 Deluxe Reverb 22W All-Tube Combo Amp',
		categoryName: 'Amplifiers & Effects',
		subcategoryName: 'Guitar Amplifiers',
		price: 1599.99,
		stock: 3,
		description:
			'A faithful recreation of the 1965 classic used in countless hit recordings, with world-famous spring reverb and vibrato.',
		isFeatured: false,
		rating: 4.9,
		reviewCount: 39,
		specifications: {
			brand: 'Fender',
			wattage: '22 Watts into 8 Ohms',
			speaker: '12" Jensen C-12K',
			tubes: '4 x 12AX7, 2 x 12AT7, 2 x 6V6, 1 x 5AR4',
		},
	},
	{
		name: 'Boss Katana-50 MkII 50W 1x12 Guitar Combo Amplifier',
		categoryName: 'Amplifiers & Effects',
		subcategoryName: 'Guitar Amplifiers',
		price: 269.99,
		stock: 18,
		description:
			'Versatile modeling guitar combo amplifier equipped with 5 unique amp characters and 60 customizable Boss effects.',
		isFeatured: false,
		rating: 4.8,
		reviewCount: 52,
		specifications: {
			brand: 'Boss',
			power: '50 Watts (switchable to 25W, 0.5W)',
			speaker: '12" Custom Boss Speaker',
			effects: 'Integrated Boss FX Engine',
		},
	},
	{
		name: 'Ampeg Rocket Bass RB-112 100W Bass Combo Amplifier',
		categoryName: 'Amplifiers & Effects',
		subcategoryName: 'Bass Amplifiers',
		price: 429.99,
		stock: 8,
		description:
			'Classic Ampeg look with modern Super Grit Technology overdrive circuit, 3-band EQ, and custom 12-inch Eminence speaker.',
		isFeatured: false,
		rating: 4.7,
		reviewCount: 16,
		specifications: {
			brand: 'Ampeg',
			power: '100 Watts',
			speaker: '12" Custom Eminence',
			features: 'SGT Overdrive, XLR DI Output',
		},
	},

	// 13-16: Pianos, Keyboards & Synthesizers
	{
		name: 'Yamaha Clavinova CLP-745 Digital Piano',
		categoryName: 'Keyboards & Synthesizers',
		subcategoryName: 'Acoustic & Digital Pianos',
		price: 3799.99,
		stock: 3,
		description:
			'Featuring the GrandTouch-S keyboard with wooden keys and binaural sampling of the Yamaha CFX and Bösendorfer Imperial concert grands.',
		isFeatured: true,
		rating: 4.9,
		reviewCount: 17,
		specifications: {
			brand: 'Yamaha',
			keyboard: 'GrandTouch-S with Wooden Keys',
			voices: 38,
			speakers: '50W + 50W x 2',
			connectivity: 'Bluetooth Audio & MIDI, USB',
		},
	},
	{
		name: 'Roland RD-88 Stage Piano',
		categoryName: 'Keyboards & Synthesizers',
		subcategoryName: 'Acoustic & Digital Pianos',
		price: 1399.99,
		stock: 5,
		description:
			'Lightweight, compact 88-key stage piano with Roland SuperNATURAL piano engine and PHA-4 standard keyboard action.',
		isFeatured: false,
		rating: 4.7,
		reviewCount: 12,
		specifications: {
			brand: 'Roland',
			keys: '88 PHA-4 with Escapement and Ivory Feel',
			soundEngine: 'ZEN-Core, SuperNATURAL Piano',
			weight: '13.5 kg',
		},
	},
	{
		name: 'Moog Subsequent 37 Paraphonic Analog Synthesizer',
		categoryName: 'Keyboards & Synthesizers',
		subcategoryName: 'Synthesizers',
		price: 1899.0,
		stock: 4,
		description:
			'A duo-paraphonic analog synthesizer featuring 2 oscillators, sub-oscillator, multidrive, ladder filter, and 37 semi-weighted keys.',
		isFeatured: true,
		rating: 5.0,
		reviewCount: 29,
		specifications: {
			brand: 'Moog',
			engine: '100% Analog Signal Path',
			polyphony: 'Monophonic or Duo-Paraphonic',
			keys: '37 Semi-Weighted with Velocity and Aftertouch',
		},
	},
	{
		name: 'Korg Minilogue XD 4-Voice Analog Polyphonic Synthesizer',
		categoryName: 'Keyboards & Synthesizers',
		subcategoryName: 'Synthesizers',
		price: 649.99,
		stock: 7,
		description:
			'Hybrid architecture combining genuine analog synthesis with an open-source digital multi-engine and high-resolution DSP effects.',
		isFeatured: false,
		rating: 4.8,
		reviewCount: 33,
		specifications: {
			brand: 'Korg',
			polyphony: '4 Voices',
			keyboard: '37 Slim Velocity-Sensitive Keys',
			sequencer: '16-step polyphonic with motion sequencing',
		},
	},

	// 17-19: MIDI Keyboards (3 requested)
	{
		name: 'Arturia KeyLab Essential 61 mk3 MIDI Keyboard Controller',
		categoryName: 'Keyboards & Synthesizers',
		subcategoryName: 'MIDI Keyboards',
		price: 269.0,
		stock: 14,
		description:
			'Universal MIDI controller keyboard with integrated DAW controls, RGB backlit pads, faders, knobs, and comprehensive software bundle.',
		isFeatured: true,
		rating: 4.8,
		reviewCount: 41,
		specifications: {
			brand: 'Arturia',
			keys: '61 Velocity-Sensitive Keys with Hybrid Synth-Piano Feel',
			controls: '9 Faders, 9 Rotary Knobs, 8 RGB Pads',
			software: 'Analog Lab V, Ableton Live Lite',
		},
	},
	{
		name: 'Novation Launchkey 49 MK3 USB MIDI Controller',
		categoryName: 'Keyboards & Synthesizers',
		subcategoryName: 'MIDI Keyboards',
		price: 229.99,
		stock: 11,
		description:
			'Intuitive and fully integrated MIDI keyboard controller for music production in Ableton Live, Logic, and all major DAWs.',
		isFeatured: false,
		rating: 4.7,
		reviewCount: 25,
		specifications: {
			brand: 'Novation',
			keys: '49 Velocity-Sensitive Keys',
			pads: '16 RGB Backlit Velocity-Sensitive Pads',
			features: 'Scale and Chord Modes, Arpeggiator',
		},
	},
	{
		name: 'Akai Professional MPK Mini Plus 37-Key MIDI Controller',
		categoryName: 'Keyboards & Synthesizers',
		subcategoryName: 'MIDI Keyboards',
		price: 169.0,
		stock: 20,
		description:
			'Expanded portable 37-key keyboard controller with dedicated transport controls, polyphonic step sequencer, and CV/Gate connectivity.',
		isFeatured: false,
		rating: 4.6,
		reviewCount: 38,
		specifications: {
			brand: 'Akai Professional',
			keys: '37 Gen 2 Dynamic Keybed',
			pads: '8 MPC RGB Pads with Note Repeat and Full Level',
			connectivity: 'USB, 5-pin MIDI In/Out, CV/Gate',
		},
	},

	// 20-21: Audio Interfaces (2 requested)
	{
		name: 'Focusrite Scarlett 2i2 4th Gen USB Audio Interface',
		categoryName: 'Studio & Audio Equipment',
		subcategoryName: 'Audio Interfaces',
		price: 199.99,
		stock: 25,
		description:
			'The worlds most popular 2-in, 2-out audio interface, redesigned with 69dB ultra-low-noise preamps, Auto Gain, and Clip Safe.',
		isFeatured: true,
		rating: 4.9,
		reviewCount: 64,
		specifications: {
			brand: 'Focusrite',
			resolution: '24-bit / 192 kHz',
			preamps: '2 4th Gen Scarlett Microphone Preamps',
			features: 'Air Mode with Harmonic Drive, Auto Gain, Clip Safe',
		},
	},
	{
		name: 'Universal Audio Volt 276 Studio USB Audio Interface',
		categoryName: 'Studio & Audio Equipment',
		subcategoryName: 'Audio Interfaces',
		price: 299.0,
		stock: 10,
		description:
			'2-in/2-out USB audio interface with built-in vintage mic preamp emulation and analog 76-style FET compressor.',
		isFeatured: false,
		rating: 4.8,
		reviewCount: 27,
		specifications: {
			brand: 'Universal Audio',
			resolution: '24-bit / 192 kHz',
			compressor: 'Built-in 76 Compressor based on 1176',
			preamp: 'Vintage Preamp Mode with Tube Emulation',
		},
	},

	// 22-23: Microphones (2 requested)
	{
		name: 'Shure SM7B Cardioid Dynamic Vocal Microphone',
		categoryName: 'Studio & Audio Equipment',
		subcategoryName: 'Microphones',
		price: 399.0,
		stock: 16,
		description:
			'Legendary dynamic vocal microphone famous for broadcast, podcasting, and vocal tracking in world-class recording studios.',
		isFeatured: true,
		rating: 5.0,
		reviewCount: 88,
		specifications: {
			brand: 'Shure',
			type: 'Dynamic',
			polarPattern: 'Cardioid',
			frequencyResponse: '50Hz to 20kHz',
			shielding: 'Electromagnetic Hum Shield',
		},
	},
	{
		name: 'Rode NT1 5th Generation Studio Condenser Microphone',
		categoryName: 'Studio & Audio Equipment',
		subcategoryName: 'Microphones',
		price: 249.0,
		stock: 12,
		description:
			'Dual-output XLR and USB condenser microphone featuring 32-bit float digital output and ultra-low 4dBA self-noise.',
		isFeatured: false,
		rating: 4.8,
		reviewCount: 35,
		specifications: {
			brand: 'Rode',
			capsule: '1-inch Gold-Sputtered Large Diaphragm',
			polarPattern: 'Cardioid',
			output: 'XLR and USB-C Dual Connect',
			selfNoise: '4 dBA',
		},
	},

	// 24-25: Basses (2 requested)
	{
		name: 'Fender Player Precision Bass 3-Color Sunburst',
		categoryName: 'Bass Guitars',
		subcategoryName: 'Electric Basses',
		price: 849.99,
		stock: 7,
		description:
			'There is nothing more classic than a Fender electric bass. The Player Precision Bass delivers seismic, legendary low end.',
		isFeatured: true,
		rating: 4.8,
		reviewCount: 29,
		specifications: {
			brand: 'Fender',
			bodyWood: 'Alder',
			neckProfile: 'Modern "C"',
			pickup: 'Player Series Alnico 5 Split Single-Coil Precision Bass',
			frets: 20,
		},
	},
	{
		name: 'Ernie Ball Music Man StingRay Special 4-String Bass',
		categoryName: 'Bass Guitars',
		subcategoryName: 'Electric Basses',
		price: 2599.0,
		stock: 4,
		description:
			'Featuring refined contours, sculpted 5-bolt neck joint, neodymium humbucking pickup, and 18-volt 3-band active preamp.',
		isFeatured: false,
		rating: 4.9,
		reviewCount: 21,
		specifications: {
			brand: 'Ernie Ball Music Man',
			bodyWood: 'Select Hardwood',
			neck: 'Roasted Figured Maple',
			preamp: '3-Band Active Preamp 18V',
		},
	},

	// 26-27: Drums (1 requested)
	{
		name: 'Roland TD-17KVX2 V-Drums Electronic Drum Kit',
		categoryName: 'Drums & Percussion',
		subcategoryName: 'Electronic Drum Kits',
		price: 1899.99,
		stock: 5,
		description:
			'Premier electronic drum set with 12" mesh snare, natural-movement VH-10 floating hi-hat, and TD-17 module with Bluetooth audio.',
		isFeatured: true,
		rating: 4.9,
		reviewCount: 32,
		specifications: {
			brand: 'Roland',
			pads: 'Double-Ply Mesh Heads',
			module: 'TD-17 with Prismatic Sound Modeling',
			cymbals: 'Thin crash and ride cymbals with choke support',
		},
	},
	{
		name: 'Pearl Export EXX 5-Piece Complete Drum Kit',
		categoryName: 'Drums & Percussion',
		subcategoryName: 'Acoustic Drum Kits',
		price: 899.0,
		stock: 4,
		description:
			'The best-selling drum set of all time, built with 6-ply Poplar and Asian Mahogany shells and Opti-Loc tom mounting system.',
		isFeatured: false,
		rating: 4.7,
		reviewCount: 23,
		specifications: {
			brand: 'Pearl',
			shellMaterial: '6-Ply 7.5mm Poplar and Asian Mahogany',
			configuration: '22" Bass, 10" & 12" Toms, 16" Floor Tom, 14" Snare',
		},
	},

	// 28-29: Orchestral Strings (Violin requested)
	{
		name: 'Yamaha V5SC Student Acoustic Violin Outfit 4/4',
		categoryName: 'Orchestral Strings',
		subcategoryName: 'Violins',
		price: 640.0,
		stock: 8,
		description:
			'Handcrafted violin made with spruce top, maple back and neck, complete with bow, shaped case, and rosin.',
		isFeatured: true,
		rating: 4.7,
		reviewCount: 19,
		specifications: {
			brand: 'Yamaha',
			size: '4/4 Full Size',
			top: 'Solid Spruce',
			backAndSides: 'Maple',
			fingerboard: 'Ebony',
			accessories: 'Wood bow, hard case, rosin',
		},
	},
	{
		name: 'Stentor Conservatoire II Orchestral Violin 4/4',
		categoryName: 'Orchestral Strings',
		subcategoryName: 'Violins',
		price: 420.0,
		stock: 6,
		description:
			'Hand-carved selected tonewoods, flame maple back, and ebony fingerboard with Shellax varnish and synthetic gut strings.',
		isFeatured: false,
		rating: 4.6,
		reviewCount: 11,
		specifications: {
			brand: 'Stentor',
			size: '4/4',
			top: 'Selected Carved Solid Spruce',
			back: 'Solid Flamed Maple',
			pegs: 'Ebony',
		},
	},

	// 30-35: Wind & Brass (Saxophone, Clarinet, Flauta Dulce, Oboe, Horn requested)
	{
		name: 'Yamaha YAS-280 Standard Eb Alto Saxophone',
		categoryName: 'Wind & Brass Instruments',
		subcategoryName: 'Saxophones',
		price: 1450.0,
		stock: 6,
		description:
			'The world standard for student and intermediate saxophonists, offering precise intonation, ergonomic keywork, and clear tone.',
		isFeatured: true,
		rating: 4.9,
		reviewCount: 42,
		specifications: {
			brand: 'Yamaha',
			key: 'Eb',
			body: 'Yellow Brass with Gold Lacquer Finish',
			auxiliaryKeys: 'High F# key, Front F',
		},
	},
	{
		name: 'Buffet Crampon E11 Bb Clarinet Outfit',
		categoryName: 'Wind & Brass Instruments',
		subcategoryName: 'Clarinets',
		price: 1190.0,
		stock: 5,
		description:
			'Crafted in France from stained African blackwood (Grenadilla), the E11 is renowned for its ease of response and focused projection.',
		isFeatured: true,
		rating: 4.8,
		reviewCount: 24,
		specifications: {
			brand: 'Buffet Crampon',
			key: 'Bb',
			bodyMaterial: 'African Blackwood (Grenadilla)',
			keys: '17 Keys, 6 Rings, Silver-Plated',
		},
	},
	{
		name: 'Yamaha YRS-312BIII Rottenburgh Soprano Recorder (Flauta Dulce)',
		categoryName: 'Wind & Brass Instruments',
		subcategoryName: 'Flutes & Recorders',
		price: 29.99,
		stock: 40,
		description:
			'Baroque fingering soprano recorder modeled after historic Rottenburgh designs, offering arched windway for expressive breath control.',
		isFeatured: false,
		rating: 4.8,
		reviewCount: 57,
		specifications: {
			brand: 'Yamaha',
			system: 'Baroque System (Flauta Dulce Soprano)',
			windway: 'Arched Windway',
			material: 'High-Density ABS Resin with Rosewood Woodgrain Finish',
			key: 'C',
		},
	},
	{
		name: 'Yamaha YOB-241 Standard Double-Reed Oboe',
		categoryName: 'Wind & Brass Instruments',
		subcategoryName: 'Oboes',
		price: 2180.0,
		stock: 3,
		description:
			'Durable matte-finish ABS resin body designed for students and developing oboists, providing stability against temperature variations.',
		isFeatured: false,
		rating: 4.7,
		reviewCount: 9,
		specifications: {
			brand: 'Yamaha',
			system: 'Simplified Conservatoire (Semi-Automatic)',
			bodyMaterial: 'Matte-finish ABS Resin',
			keys: 'Silver-Plated Nickel Silver',
		},
	},
	{
		name: 'Conn 8D Vintage Series Double French Horn',
		categoryName: 'Wind & Brass Instruments',
		subcategoryName: 'French Horns',
		price: 4690.0,
		stock: 2,
		description:
			'The legendary American orchestral French horn. Nickel silver construction creates the deep, dark, rich symphonic sound.',
		isFeatured: true,
		rating: 5.0,
		reviewCount: 15,
		specifications: {
			brand: 'Conn',
			key: 'F/Bb Double Horn (Geyer/Kruspe Style)',
			bore: '0.468" Bore',
			bell: '12-1/4" Large Throat Nickel Silver Bell',
		},
	},
	{
		name: 'Pearl Flutes Quantz 505E Silver Plated Concert Flute',
		categoryName: 'Wind & Brass Instruments',
		subcategoryName: 'Flutes & Recorders',
		price: 780.0,
		stock: 8,
		description:
			'Features Pearl signature Pinless mechanism and One-Piece Core-Bar construction with split E mechanism for effortless high notes.',
		isFeatured: false,
		rating: 4.7,
		reviewCount: 16,
		specifications: {
			brand: 'Pearl Flutes',
			key: 'C',
			headjointAndBody: 'Silver-Plated Nickel Silver',
			mechanism: 'Split E Mechanism, Offset G',
		},
	},
];

export const SEED_STORE_SETTINGS = {
	storeName: 'Armoniq',
	slogan: 'Premium Musical Instruments & Pro Audio Equipment',
	description:
		'Armoniq is the premier Latin American music store specializing in iconic guitars, studio synthesizers, pro audio interfaces, orchestral woodwinds, and precision accessories.',
	favicon:
		'https://res.cloudinary.com/armoniq/image/upload/v1/branding/favicon.ico',
	headerLogo:
		'https://res.cloudinary.com/armoniq/image/upload/v1/branding/armoniq-logo-header.png',
	footerLogo:
		'https://res.cloudinary.com/armoniq/image/upload/v1/branding/armoniq-logo-footer.png',
	isotipo:
		'https://res.cloudinary.com/armoniq/image/upload/v1/branding/armoniq-isotipo.png',
	contact: {
		email: 'contact@armoniq.com',
		phone: '+57 300 987 6543',
		address: 'Calle 100 # 15-20, Bogotá D.C., Colombia',
	},
	socialLinks: {
		facebook: 'https://facebook.com/armoniqmusic',
		instagram: 'https://instagram.com/armoniqmusic',
		twitter: 'https://twitter.com/armoniqmusic',
		youtube: 'https://youtube.com/@armoniqmusic',
		tiktok: 'https://tiktok.com/@armoniqmusic',
	},
	currency: 'COP',
};

export const SEED_BANNERS = [
	{
		title: 'Black Friday Pro Audio Sale',
		description:
			'Up to 35% off on studio monitors, interfaces, and microphones.',
		image: 'https://res.cloudinary.com/armoniq/image/upload/v1/banners/banner-pro-audio-sale.jpg',
		link: '/products?category=audio-recording',
		position: 1,
		isActive: true,
	},
	{
		title: 'Fender Custom Shop Showcase',
		description:
			'Discover legendary Stratocasters and Telecasters in stock.',
		image: 'https://res.cloudinary.com/armoniq/image/upload/v1/banners/banner-fender-custom.jpg',
		link: '/products?category=guitars',
		position: 2,
		isActive: true,
	},
	{
		title: 'Moog Synthesizers In Stock',
		description:
			'Pure analog power. Explore the Sub 37 and Minimoog Model D.',
		image: 'https://res.cloudinary.com/armoniq/image/upload/v1/banners/banner-moog-synths.jpg',
		link: '/products?category=keyboards-synths',
		position: 3,
		isActive: true,
	},
];

export const SEED_SLIDES = [
	{
		title: 'Experience The Pure Tone of American Classics',
		description:
			'Handcrafted electric and acoustic guitars from Fender, Gibson, and PRS.',
		image: 'https://res.cloudinary.com/armoniq/image/upload/v1/slides/hero-electric-guitars.jpg',
		link: '/products?category=guitars',
		ctaText: 'Explore Guitars',
		ctaLink: '/products?category=guitars',
		order: 1,
		isActive: true,
	},
	{
		title: 'Pro Audio & World-Class Recording Gear',
		description:
			'Preamps, tube microphones, and audio interfaces engineered for critical listening.',
		image: 'https://res.cloudinary.com/armoniq/image/upload/v1/slides/hero-studio-recording.jpg',
		link: '/products?category=audio-recording',
		ctaText: 'Shop Studio Gear',
		ctaLink: '/products?category=audio-recording',
		order: 2,
		isActive: true,
	},
	{
		title: 'Synthesizers, Stage Pianos & MIDI Controllers',
		description:
			'Unleash sonic exploration with instruments from Nord, Moog, Roland, and Yamaha.',
		image: 'https://res.cloudinary.com/armoniq/image/upload/v1/slides/hero-synths-keyboards.jpg',
		link: '/products?category=keyboards-synths',
		ctaText: 'Explore Keyboards',
		ctaLink: '/products?category=keyboards-synths',
		order: 3,
		isActive: true,
	},
];

export const SEED_BLOG_POSTS = [
	{
		title: 'The Ultimate Guide to Choosing Your First All-Tube Guitar Amplifier',
		slug: 'ultimate-guide-first-tube-amplifier',
		excerpt:
			'Learn the difference between EL34 and 6L6 tubes, master volumes, attenuators, and how to pick the right wattage for bedroom vs stage.',
		content: `
# The Ultimate Guide to Choosing Your First All-Tube Guitar Amplifier

Tube amplifiers have defined the sound of rock, blues, jazz, and modern metal for more than seven decades. The natural compression, harmonic richness, and dynamic touch sensitivity of vacuum tubes remain unmatched by solid-state alternatives.

## Why Choose a Tube Amp?
When you dig into a tube amp, it pushes back with rich even-order harmonics. Soft pick attacks produce crystalline cleans, while digging in causes the power section to bloom into creamy overdrive.

### Key Considerations:
1. **Wattage vs. Volume**: A 15-watt tube amp is easily loud enough to play with a live drummer. For home use, look for power scaling down to 1W or 0.1W.
2. **Preamp vs. Power Tubes**: 12AX7 tubes provide high-gain preamp shaping, while power tubes (such as EL84, EL34, 6V6, 6L6) determine the headroom and low-end tightness.
3. **Effects Loop**: Essential if you run time-based effects like digital delays and reverbs after high-gain preamp distortion.

Visit Armoniq to test boutique tube amps in person in our soundproof listening room!
		`,
		coverImage:
			'https://res.cloudinary.com/armoniq/image/upload/v1/blog/post-tube-amplifiers.jpg',
		status: BlogPostStatus.PUBLISHED,
		tags: ['Guitar Amplifiers', 'Tone Tips', 'Gear Guide'],
		metaTitle:
			'Choosing Your First Tube Guitar Amplifier | Armoniq Tone Guide',
		metaDescription:
			'Expert guide on tube amplifiers, power tubes, wattage, and tone characteristics for studio and stage.',
	},
	{
		title: 'Analog vs. Digital Synthesizers: Which Is Right For Your Production?',
		slug: 'analog-vs-digital-synthesizers-production-guide',
		excerpt:
			'A deep dive into voltage-controlled oscillators, wavetable synthesis, polyphony, and modern hybrid keyboards.',
		content: `
# Analog vs. Digital Synthesizers: Which Is Right For Your Production?

In modern music production, the debate between analog warm drift and digital precision is more vibrant than ever.

## Pure Analog: Discrete Voltage & Organic Warmth
Instruments like the Moog Subsequent 37 use physical analog oscillators and discrete transistor ladder filters. The slight voltage fluctuation creates micro-detuning that sounds alive and massive in any mix.

## Digital & Wavetable: Endless Sonic Complexity
Digital synthesizers excel at crystalline pads, complex metallic textures, and massive polyphony (16 to 128 voices). Modern DSP engines can reproduce physical modeling, FM synthesis, and granular sampling that no analog circuit can duplicate.

Explore both worlds in our Synthesizer & Keyboards section at Armoniq.
		`,
		coverImage:
			'https://res.cloudinary.com/armoniq/image/upload/v1/blog/post-analog-vs-digital-synths.jpg',
		status: BlogPostStatus.PUBLISHED,
		tags: ['Synthesizers', 'Music Production', 'Sound Design'],
		metaTitle: 'Analog vs Digital Synthesizers Guide | Armoniq Music',
		metaDescription:
			'Comparing analog circuitry and digital DSP synthesis engines for producers and keyboardists.',
	},
];
