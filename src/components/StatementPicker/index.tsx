import { Anchor, Box, Button, Group, Text } from "@mantine/core";
import { useState } from "react";
import {
    PICKER_QUESTIONS,
    PICKER_START,
    PICKER_STATEMENTS,
    type PickerAnswer,
} from "~/utils/statement-picker";
import classes from "./style.module.scss";

/** One step of the path: the question that was asked and the answer given. */
interface Step {
    question: string;
    answer: PickerAnswer;
}

/**
 * Walks the reader through the questions that decide between `CREATE`,
 * `INSERT`, `RELATE`, `UPDATE` and `UPSERT`, and ends at the statement.
 */
export function StatementPicker() {
    const [steps, setSteps] = useState<Step[]>([]);
    const last = steps[steps.length - 1]?.answer.next;
    const statement = last && "statement" in last ? PICKER_STATEMENTS[last.statement] : undefined;
    const questionId = last && "question" in last ? last.question : PICKER_START;
    const question = statement ? undefined : PICKER_QUESTIONS[questionId];

    return (
        <Box className={classes.root}>
            {steps.length > 0 && (
                <Box
                    component="ol"
                    className={classes.trail}
                >
                    {steps.map((step) => (
                        <li key={step.question}>
                            <Text
                                component="span"
                                c="dimmed"
                            >
                                {PICKER_QUESTIONS[step.question].question}
                            </Text>{" "}
                            <Text
                                component="span"
                                fw={500}
                            >
                                {step.answer.label}
                            </Text>
                        </li>
                    ))}
                </Box>
            )}

            {question && (
                <Box>
                    <Text
                        fw={500}
                        c="bright"
                        mb="sm"
                        aria-live="polite"
                    >
                        {question.question}
                    </Text>
                    <Group gap="xs">
                        {question.answers.map((answer) => (
                            <Button
                                key={answer.label}
                                variant="default"
                                radius="xl"
                                onClick={() =>
                                    setSteps([...steps, { question: question.id, answer }])
                                }
                            >
                                {answer.label}
                            </Button>
                        ))}
                    </Group>
                </Box>
            )}

            {statement && (
                <Box aria-live="polite">
                    <Text c="dimmed">Use</Text>
                    <Anchor
                        href={statement.href}
                        fz="xl"
                        fw={500}
                        ff="monospace"
                    >
                        {statement.name}
                    </Anchor>
                    <Text mt="xs">{statement.description}</Text>
                </Box>
            )}

            {steps.length > 0 && (
                <Group
                    gap="xs"
                    mt="md"
                >
                    <Button
                        variant="subtle"
                        size="compact-sm"
                        onClick={() => setSteps(steps.slice(0, -1))}
                    >
                        Back
                    </Button>
                    <Button
                        variant="subtle"
                        size="compact-sm"
                        onClick={() => setSteps([])}
                    >
                        Start again
                    </Button>
                </Group>
            )}
        </Box>
    );
}
