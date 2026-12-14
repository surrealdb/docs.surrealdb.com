-- Just the part of the word lookup data that links the forms of "sein" to their root.
-- Load it into an empty database with the /sql endpoint or the Studio query view.
DEFINE ANALYZER lang_de TOKENIZERS blank, punct FILTERS lowercase;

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
DEFINE FIELD speaker ON line TYPE option<string>;
DEFINE FIELD body ON line TYPE string;
DEFINE FIELD words ON line TYPE array<record<en | de>> REFERENCE VALUE
	array::distinct(
		search::analyze('lang_' + $this.lang, $this.body)
			.filter(|$t| $t.is_alpha())
			.map(|$t| type::record($this.lang, $t))
	);

UPSERT de:sein SET headword = 'sein', pos = 'det, noun, verb', means = [en:`to be`, en:`to exist`];
UPSERT de:bin SET form = 'first-person, present, singular', root = [de:sein];
UPSERT de:bist SET form = 'present, second-person, singular', root = [de:sein];
UPSERT de:gewesen SET headword = 'gewesen', pos = 'adj', form = 'participle, past', root = [de:sein], means = [en:former];
UPSERT de:ist SET form = 'present, singular, third-person', root = [de:sein];
UPSERT de:sei SET form = 'imperative, singular', root = [de:sein];
UPSERT de:seid SET form = 'imperative, plural', root = [de:sein];
UPSERT de:seist SET form = 'second-person, singular, subjunctive-i', root = [de:sein];
UPSERT de:sind SET form = 'plural, present, third-person', root = [de:sein];
UPSERT de:war SET form = 'preterite, singular, third-person', root = [de:sein];
UPSERT de:waren SET form = 'first-person, plural, preterite, third-person', root = [de:sein, de:ware];
UPSERT de:warst SET form = 'preterite, second-person, singular', root = [de:sein];
UPSERT de:wart SET form = 'plural, preterite, second-person', root = [de:sein];
UPSERT de:`wäre` SET form = 'first-person, singular, subjunctive-ii, third-person', root = [de:sein];
UPSERT de:`wären` SET form = 'first-person, plural, subjunctive-ii, third-person', root = [de:sein];
UPSERT de:`wärest` SET form = 'second-person, singular, subjunctive-ii', root = [de:sein];
UPSERT de:`wäret` SET form = 'plural, second-person, subjunctive-ii', root = [de:sein];
UPSERT de:`wärst` SET form = 'second-person, singular, subjunctive-ii', root = [de:sein];
UPSERT de:`wärt` SET form = 'plural, second-person, subjunctive-ii', root = [de:sein];

CREATE line:['faust', 367] SET lang = 'de', speaker = 'Faust', body = 'Und bin so klug als wie zuvor;';
