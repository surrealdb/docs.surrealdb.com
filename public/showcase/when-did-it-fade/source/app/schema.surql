DEFINE TABLE thing SCHEMALESS;
DEFINE TABLE capture SCHEMALESS;
DEFINE TABLE telegrams SCHEMALESS;
DEFINE TABLE cassettes SCHEMALESS;
DEFINE TABLE point SCHEMALESS;
DEFINE INDEX point_year ON point FIELDS thing, year;

CREATE thing:telegram SET name = 'The telegram', invented = 1844, half_life = 6;
CREATE thing:cassette SET name = 'The audio cassette', invented = 1963, half_life = 1.5;
CREATE thing:flash SET name = 'Adobe Flash', invented = 1996, half_life = 2;

-- 95% Wilson interval of a share, as percentages
DEFINE FUNCTION fn::wilson($k: number, $n: number) -> object {
	LET $p = <float> $k / $n;
	LET $z = 1.96f;
	LET $d = 1 + $z * $z / $n;
	LET $c = ($p + $z * $z / (2 * $n)) / $d;
	LET $h = $z * math::sqrt($p * (1 - $p) / $n + $z * $z / (4 * $n * $n)) / $d;
	{ low: math::max([0, ($c - $h) * 100]), high: math::min([100, ($c + $h) * 100]) }
};

-- The level of a thing in any year, from the points around it
DEFINE FUNCTION fn::estimate($thing: record<thing>, $year: int) -> object {
	LET $t = $thing.*;
	IF $year < $t.invented { RETURN { value: 0, low: 0, high: 0, basis: 'not invented' } };
	LET $prev = (SELECT * FROM point WHERE thing = $thing AND year <= $year ORDER BY year DESC LIMIT 1)[0];
	LET $next = (SELECT * FROM point WHERE thing = $thing AND year > $year ORDER BY year LIMIT 1)[0];
	IF $prev.year = $year {
		RETURN { value: $prev.value, low: $prev.low, high: $prev.high, basis: $prev.basis }
	};
	-- After invention and before the first figure: rise from zero
	IF $prev = NONE {
		LET $s = <float> ($year - $t.invented) / ($next.year - $t.invented);
		RETURN { value: $next.value * $s, low: $next.low * $s, high: $next.high * $s, basis: 'estimated' }
	};
	-- After the last figure: halve every half_life years, never reaching zero
	IF $next = NONE {
		LET $f = math::pow(0.5f, <float> ($year - $prev.year) / $t.half_life);
		RETURN { value: $prev.value * $f, low: 0, high: $prev.high * $f, basis: 'projected' }
	};
	LET $s = <float> ($year - $prev.year) / ($next.year - $prev.year);
	-- A long silent decline follows a geometric curve, other gaps a straight line
	IF $prev.geometric {
		LET $v = $prev.value * math::pow(<float> $next.value / $prev.value, $s);
		RETURN { value: $v, low: $v, high: $v, basis: 'estimated' }
	};
	{
		value: $prev.value + ($next.value - $prev.value) * $s,
		low: $prev.low + ($next.low - $prev.low) * $s,
		high: $prev.high + ($next.high - $prev.high) * $s,
		basis: 'estimated'
	}
};
