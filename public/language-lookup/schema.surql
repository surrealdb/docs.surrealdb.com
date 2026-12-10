-- Schema for the walkthrough "Build a word lookup for a language learner".
-- Load the three files in this order through the /sql endpoint, not `surreal import`:
-- the `words` field of a line is computed, and an import skips field processing.
DEFINE ANALYZER lang_de TOKENIZERS blank, punct FILTERS lowercase;
DEFINE ANALYZER lang_en TOKENIZERS blank, punct FILTERS lowercase;

DEFINE TABLE language SCHEMAFULL;
DEFINE FIELD name ON language TYPE string;
CREATE language:de SET name = 'German';
CREATE language:en SET name = 'English';

DEFINE TABLE en SCHEMAFULL;
DEFINE FIELD pos ON en TYPE option<string>;

DEFINE TABLE de SCHEMAFULL;
DEFINE FIELD headword ON de TYPE option<string>;
DEFINE FIELD pos ON de TYPE option<string>;
DEFINE FIELD form ON de TYPE option<string>;
DEFINE FIELD root ON de TYPE option<array<record<de>>> REFERENCE;
DEFINE FIELD means ON de TYPE option<array<record<en>>> REFERENCE;

DEFINE TABLE line SCHEMAFULL;
DEFINE FIELD lang ON line TYPE 'en' | 'de';
DEFINE FIELD scene ON line TYPE option<string>;
DEFINE FIELD speaker ON line TYPE option<string>;
DEFINE FIELD body ON line TYPE string;
DEFINE FIELD words ON line TYPE array<record<en | de>> REFERENCE VALUE
	array::distinct(
		search::analyze('lang_' + $this.lang, $this.body)
			.filter(|$t| $t.is_alpha())
			.map(|$t| type::record($this.lang, $t))
	);

DEFINE TABLE translation SCHEMAFULL;
DEFINE FIELD result ON translation TYPE string;

DEFINE FUNCTION fn::lookup($lang: string, $selection: string) -> array<object> {
	LET $name = type::record('language', $lang).name;
	RETURN search::analyze('lang_' + $lang, $selection)
		.filter(|$t| $t.is_alpha())
		.map(|$t| {
			LET $word = type::record($lang, $t);
			LET $roots = $word.root ?? [];
			LET $heads = IF $roots.len() > 0 { $roots } ELSE { [$word] };
			RETURN {
				word: $word,
				root: $roots,
				english: array::distinct(array::flatten($heads.map(|$h| $h.means ?? []))),
				wiktionary: $heads.map(|$h| 'https://en.wiktionary.org/wiki/' + ($h.headword ?? record::id($h)) + '#' + $name)
			};
		});
};

DEFINE FUNCTION fn::same_word($word: string) -> array<object> {
	LET $start = type::record('de', string::lowercase($word));
	LET $roots = $start.root ?? [$start];
	LET $forms = array::distinct(array::concat($roots, array::flatten($roots.map(|$r| $r<~(de FIELD root)))));
	LET $lines = array::distinct(array::flatten($forms.map(|$f| $f<~line)));
	RETURN SELECT record::id(id)[1] AS n, speaker, body, words.filter(|$w| $w IN $forms) AS matched FROM $lines ORDER BY id;
};
