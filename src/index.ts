import { gateway, generateText } from "ai";
import "dotenv/config"

const result1 = await generateText({
  model: gateway("openai/gpt-5-nano"),
  prompt: "What is the meaning of life? Think hard, but respond only with one word.",
})


const content1 = result1.response.messages[0].content
const totalUsage1 = result1.totalUsage

console.log("content", content1)
console.log("\ntotalUsage", totalUsage1)

console.log(`
From inspecting \`totalUsage\`, it is trivial that \`reasoningTokens\` is baked into \`outputTokens\` since
there is no way the word "Love" is ${totalUsage1.outputTokens} tokens.

Also observe how even though reasoning tokens were used, the reasoning data part is an empty string.

The question then becomes: In this case, how should token usage be calculated?

If you simply sum \`inputTokens\` + \`outputTokens\`, you'll get ${(totalUsage1.inputTokens ?? 0) + (totalUsage1.outputTokens ?? 0)} tokens.
For a context window of 1 000 tokens, that would mean you have ${1_000 - ((totalUsage1.inputTokens ?? 0) + (totalUsage1.outputTokens ?? 0))} tokens left.

Let's try to send another message within the same conversation. I'll ask what color grass is.
`)

const result2 = await generateText({
  model: gateway("openai/gpt-5-nano"),
  messages: [
    {
      role: "user",
      content: "What is the meaning of life? Think hard, but respond only with one word."
    },
    result1.response.messages[0],
    {
      role: "user",
      content: "What color is grass? Respond only with the color"
    }
  ]
})

const content2 = result2.response.messages[0].content
const totalUsage2 = result2.totalUsage

console.log("content", content2)
console.log("\ntotalUsage", totalUsage2)

console.log(`
Wait, what? How did \`totalTokens\` decrease between the messages? Surely, it should have increased, right?

\`inputTokens\` is only ${totalUsage2.inputTokens} tokens, but we returned ${(totalUsage1.inputTokens ?? 0) + (totalUsage1.outputTokens ?? 0)} in the first message.

Where did the tokens go?

The reason is that, as stated earlier, \`outputTokens\` includes \`reasoningTokens\`! An important insight here is that even thought he model used reasoning tokens,
that does not mean that the reasoning has to be sent to the client!

So that's the explanation -- if the model uses reasoning tokens, but sends an empty reasoning data part back, then the formula \`inputTokens\` + \`outputTokens\`
for determining token usage (to display in client) is wrong!

The correct formula would be \`inputTokens\` + \`outputTokens\` - \`reasoningTokens\`, or simpler, \`totalTokens\` - \`reasoningTokens\`.

But this is only the case if the reasoning data part is empty, if it's not then the former formula is correct.

So actual token usage in the first message is ${(totalUsage1.totalTokens ?? 0) - (totalUsage1.reasoningTokens ?? 0)} tokens, and ${(totalUsage2.totalTokens ?? 0) - (totalUsage2.reasoningTokens ?? 0)} in the second.


The conclusion is:

In order to determine token usage in the context of showing how many tokens are left in the context window, it is essential to only look at tokens sent back to the client by
inspecting the data parts. Tokens used by the model != tokens sent back to the client. And tokens sent back to the client is the definition of token usage, 
in the context of showing how many tokens are left in the context window.
`)