# Full docs review

Note: feel free to push back on any of these, even if it looks like I'm giving orders (please read them as tone, not straight up instructions to follow to the letter). I'm writing down my thoughts as I have them.

## General comments

## https://surrealdb.com/docs

* The left menu says "Agent setup, Running, Languages". Since Running comes after Agent setup, it sort of feels like Running has something to do with agents when really it's about the database itself. 

## https://surrealdb.com/docs/what-is-surrealdb

* Rewrite the intro a tad, still mention Rust but don't make it the first sentence.
* This page introduces Agent Memory but Agent Memory has its own docs so it shouldn't be here besides a brief intro and a link to the Agent Memory side.

## https://surrealdb.com/docs/agents

* Should this section really have a page per agent service? I'm playing with the idea of merging them.

## https://surrealdb.com/docs/running/overview

* "SurrealDB Studio Sandbox (under a minute)" - How about we start this out with a blank embed with a bit of sample data? Because technically that's the easiest way to get started. Also, does Studio still have a sandbox?
* On a related thought, what if the Studio login screen had an embedded sandbox? That could allow people to try out a query or two if they didn't feel like logging in yet.
* "The default is a serverless SurrealDB Earth instance, which scales to zero when idle." - this feels like too much information, a new user will see SurrealDB Cloud and then SurrealDB Earth and have no idea why there are two names.
* "Installation (about 10 minutes)" - 10 minutes? Isn't it just a single command?

## https://surrealdb.com/docs/running/sandbox

* This whole page is super short, I wonder if it's even needed if we already mentioned it just one page previous.

## https://surrealdb.com/docs/running/installation

* As a reader on this page, I would like to be able to grab the installation command without needing to navigate to a new page. So this is making me think that the separate Linux/macOS/Windows pages don't need to exist.

## https://surrealdb.com/docs/running/installation/beta

* Do we still ship beta versions? I think we probably just have nightly at the moment. (Back in 2024 or so we had a railroad release method in which nightly then beta was released, just like in Rust, but I don't think it's being used currently)

## https://surrealdb.com/docs/running/installation/nightly

* Could add a link to the draft PR that contains everything in main since I assume that is what nightly contains. (And the website preview which should stay the same too)

## https://surrealdb.com/docs/running/in-memory

* Don't need to write "Since SurrealDB 3.0" anymore since 3.0 and beyond is essentially the only parts we care about now.
* I see that `surreal db start --user root --pass secret --bind 0.0.0.0:8080` shows the first 0 as orange and the rest are white. File an issue on ui-kit for that?
* "About SurrealMX" should be renamed and possibly the section rephrased somewhat, it's okay to mention SurrealMX but I don't want to confuse a reader who is just reading this as SurrealDB in memory and suddenly sees this new term. We could massage the whole page so that it's more clear that it's nothing you have to do any extra work to use.
* Ctrl+C: is this called command C for Macs? Or use that funny symbol instead of writing command? (Not exactly sure how Mac users work despite using a Mac myself for work)
* "Next steps" - This reminds me, I think we have a lot of these "Next steps" sections in the docs which reflect a previous structure that doesn't exist anymore. And here it comes across as a bit silly such as recommending to use the Sandbox as a "next step" even though the Sandbox page is further up in the same section. And then a random recommendation to check out the SELECT statement which is in the reference page. So I'm considering either 1) just removing these "Next steps" sections, or 2) something more concrete and automatically generated such as similar pages. That could potentially give users more to wade through after reaching the end of a page and even help us in identifying unneeded duplicates. But not entirely sold on the idea. (Plus we already have "Learn more about this topic" at this point too)

## https://surrealdb.com/docs/running/file-backed

* "uses SurrealKV 1.0" - how about just SurrealKV? SurrealKV is already at version 1.4 anyway and the docs are about the query level, not the nitty gritty of the storage engines. (Just whatever a user on the query level needs to know)
* "SurrealKV runs on Linux, macOS and Windows, and in the browser" - I wonder, are there any steps to manually compile it along with the database for people on obscure architectures?


## https://surrealdb.com/docs/running/docker-sandboxes

* I'm considering whether Docker could be in its own section, similar to Installation. Because the Docker page is quite long, and someone browsing the menu on the left who isn't interested in Docker presumably doesn't want to see more than one mention of it.


## https://surrealdb.com/docs/languages/community

* There is an example for Elixir here but nothing for the others, which is a bit awkward. Could we add one for each of the others? (Doesn't have to be strictly checked, here we are just showing what the community has put together)
* I noticed the other day that there is a Gleam SDK in development: https://hex.pm/packages/suweal could add it too and mention that it's in development.