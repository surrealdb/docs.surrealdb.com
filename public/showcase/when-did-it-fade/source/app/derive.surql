-- Flash: the share of sampled front pages. A year's sample is small, so each
-- point pools it with the samples either side. The first and last stand alone.
LET $rows = (SELECT year, count() AS checked, count(embedded) AS found FROM capture WHERE known GROUP BY year ORDER BY year);
FOR $i IN 0..$rows.len() {
	LET $row = $rows[$i];
	LET $pool = IF $i = 0 OR $i = $rows.len() - 1 { [$row] } ELSE { [$rows[$i - 1], $row, $rows[$i + 1]] };
	LET $found = math::sum($pool.found);
	LET $checked = math::sum($pool.checked);
	LET $ci = fn::wilson($found, $checked);
	CREATE point SET thing = thing:flash, year = $row.year, value = <float> $found * 100 / $checked,
		low = $ci.low, high = $ci.high, basis = 'sampled', checked = $row.checked, found = $row.found,
		raw = <float> $row.found * 100 / $row.checked, pooled_found = $found, pooled_checked = $checked;
};

-- Telegrams: counted totals, in thousands of messages
FOR $row IN (SELECT * FROM telegrams) {
	CREATE point SET thing = thing:telegram, year = $row.year, value = $row.thousands,
		low = $row.thousands, high = $row.thousands, geometric = $row.year = 1970,
		basis = IF $row.year = 2005 { 'reported' } ELSE { 'counted' }, source = $row.source;
};

-- Cassettes: millions of units, including cassette singles
FOR $row IN (SELECT * FROM cassettes) {
	CREATE point SET thing = thing:cassette, year = $row.year, value = $row.millions,
		low = $row.millions, high = $row.millions, basis = 'counted', source = $row.source;
};

-- One row for each thing and year, as a share of that thing's own peak
FOR $t IN (SELECT VALUE id FROM thing) {
	LET $peak = math::max((SELECT VALUE value FROM point WHERE thing = $t));
	FOR $year IN 1830..=2030 {
		LET $e = fn::estimate($t, $year);
		CREATE yearly SET thing = $t, year = $year, value = $e.value, basis = $e.basis,
			share = $e.value * 100 / $peak, low = $e.low * 100 / $peak, high = $e.high * 100 / $peak;
	};
	-- Milestone years, read off the yearly curve
	LET $common = math::min((SELECT VALUE year FROM yearly WHERE thing = $t AND share >= 25));
	LET $height = math::min((SELECT VALUE year FROM yearly WHERE thing = $t AND share >= 75));
	LET $height_end = math::max((SELECT VALUE year FROM yearly WHERE thing = $t AND share >= 75));
	LET $common_end = math::max((SELECT VALUE year FROM yearly WHERE thing = $t AND share >= 25));
	LET $rare_start = math::max((SELECT VALUE year FROM yearly WHERE thing = $t AND share >= 5));
	UPDATE $t SET peak = $peak, milestones = [
		{ kind: 'invented', year: invented },
		{ kind: 'common', year: $common },
		{ kind: 'height', year: $height },
		{ kind: 'declining', year: $height_end + 1 },
		{ kind: 'niche', year: $common_end + 1 },
		{ kind: 'rare', year: $rare_start + 1 }
	];
};
