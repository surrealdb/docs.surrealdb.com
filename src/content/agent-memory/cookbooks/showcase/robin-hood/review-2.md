
## https://surrealdb.com/docs/learn/querying

* MongoDB can be used too (direct link to https://github.com/surrealdb/mql.js for now)
* "Concepts and guides" - good list but I think it could be rephrased like this:

"I want to..."
- group statements so they succeed or fail together - Transactions
- assert query results as part of a test suite - Testing
- and so on

Also, I think that we don't need to split it into "Concepts and guides" / "Performance" / "Custom APIs" since all of them represent something a user might want to learn. i.e. a user on this page won't care about the menu structure, just how to find what they want.

## https://surrealdb.com/docs/learn/querying/surrealql/what-is-surrealql

* "Key features": I think a few of these might be superfluous, such as "Data manipulation" (I can't imagine a database that didn't have that).
* The image at the end is old (from Surrealist) and also kind of out of place. I think removing it is best, should anything replace it though? (an embedded query perhaps)

## https://surrealdb.com/docs/learn/querying/surrealql/writing-surrealql

* This whole page feels like it could just be a section in the previous page. What do you think? Feels like a flyover page.
* Also, GraphQL is too prominent now. This comes from when it was the only way besides SurrealQL to query but now we have all the wire protocols so it doesn't need this much emphasis.

## https://surrealdb.com/docs/learn/querying/surrealql/statements-and-values

* I wonder if the flowchart can be made into an interactive one? Could be fun if the user clicks on Create/Update, then chooses a kind, and so on.


## https://surrealdb.com/docs/learn/querying/surrealql/sample-queries

* "SurrealQL's basic shape is largely equivalent to SQL, but includes..." - we've already mention this quite a few times (that it's largely equivalent to SQL) so at this point I don't think we need it. Let's do a check throughout the whole docs to make sure that there aren't any sub-pages that reintroduce SurrealQL when it has already been introduced.
* There's a certain amount of space before each embed, can this be reduced? Looks like two lines. The end result is that text just after an embed is quite close to it and looks like it's part of the previous example, not the next.
* "Querying data with SELECT" and elsewhere: I noticed that `full` in the output is 'NONE NONE', which is a bug I thought was already fixed? Can you check if an issue in surrealdb-private needs to be submitted to let the team know?
* "Where next": basically the same as "Next steps" which we checked, here as well it's listing pages that were already encountered. Perhaps we should do a documentation-wide check not just for "Where next" but any section at the end that lists links in this sort of way.

## https://surrealdb.com/docs/learn/querying/surrealql/executing-queries

* Huh, basically the same as https://surrealdb.com/docs/learn/querying/surrealql/writing-surrealql, don't you think?
* Only mentions SurrealQL, GraphQL and SDKs. I'm actually now wondering if we should have a single element to use wherever we need to show users how to query SurrealDB. Then only that would need to be modified when something new is added.
* "It closely resembles traditional SQL..." - yup, looks like there's a lot of this. Strengthens the point above about removing this stuff.
* Postman: I think we can remove Postman wherever it's presented as *the* way to make HTTP queries. That was the case way in the past (up to about 2024 I think) but now it's just one of many.
* RPC: I think this was written before we had a lot of SDKs, feels almost like it's telling the user to do a lot of work to give RPC a try when really it's just used for the SDKs and *maybe* for the rare case that an old-school coder has a direct client.
* GraphQL question: I forget, does this work with Studio yet? It didn't originally.
* "SDKs": here too the list is incomplete. Perhaps a single element for SDKs too? (As an aside, using these elements could allow us to more easily identify duplicate pages)

## https://surrealdb.com/docs/learn/querying/surrealql/executing-queries/via-cli

* Screenshots are out of date, I can send you two screenshots. What resolution is best?


## https://surrealdb.com/docs/learn/querying/surrealql/executing-queries/via-sdks

* Maybe this could be the general format for the SDK element. Why do they all say AVAILABLE though? That seems superfluous. Obviously they are available if we say they are usable.


## https://surrealdb.com/docs/learn/querying/surrealql/executing-queries/via-studio

* This seems a bit of out date, it's saying that you could use main/main but that is the default ns/db config anyway.
* Since we have automated screenshots, shall we add one to this page? Could just choose one from the SurrealDB Studio documentation. Without a screenshot it defeats the purpose a bit.


## https://surrealdb.com/docs/learn/querying/surrealql/executing-queries/via-http

* Postman: same as above.