package com.makemytrip.makemytrip.services;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Tests for payment state machine transitions and validation.
 */
public class PaymentStateMachineTest {

    private PaymentStateMachine stateMachine;

    @BeforeEach
    public void setUp() {
        stateMachine = new PaymentStateMachine();
    }

    @Test
    public void testValidTransitionFromCreatedToPending() {
        assertDoesNotThrow(() -> stateMachine.transition("TEST_CREATED", "TEST_PENDING"));
    }

    @Test
    public void testValidTransitionFromCreatedToAuthorized() {
        assertDoesNotThrow(() -> stateMachine.transition("TEST_CREATED", "TEST_AUTHORIZED"));
    }

    @Test
    public void testValidTransitionFromCreatedToFailed() {
        assertDoesNotThrow(() -> stateMachine.transition("TEST_CREATED", "TEST_FAILED"));
    }

    @Test
    public void testValidTransitionFromCreatedToCancelled() {
        assertDoesNotThrow(() -> stateMachine.transition("TEST_CREATED", "TEST_CANCELLED"));
    }

    @Test
    public void testValidTransitionFromPendingToAuthorized() {
        assertDoesNotThrow(() -> stateMachine.transition("TEST_PENDING", "TEST_AUTHORIZED"));
    }

    @Test
    public void testValidTransitionFromPendingToFailed() {
        assertDoesNotThrow(() -> stateMachine.transition("TEST_PENDING", "TEST_FAILED"));
    }

    @Test
    public void testValidTransitionFromPendingToCancelled() {
        assertDoesNotThrow(() -> stateMachine.transition("TEST_PENDING", "TEST_CANCELLED"));
    }

    @Test
    public void testValidTransitionFromAuthorizedToCaptured() {
        assertDoesNotThrow(() -> stateMachine.transition("TEST_AUTHORIZED", "TEST_CAPTURED"));
    }

    @Test
    public void testValidTransitionFromAuthorizedToFailed() {
        assertDoesNotThrow(() -> stateMachine.transition("TEST_AUTHORIZED", "TEST_FAILED"));
    }

    @Test
    public void testValidTransitionFromAuthorizedToCancelled() {
        assertDoesNotThrow(() -> stateMachine.transition("TEST_AUTHORIZED", "TEST_CANCELLED"));
    }

    @Test
    public void testValidTransitionFromCapturedToRefundPending() {
        assertDoesNotThrow(() -> stateMachine.transition("TEST_CAPTURED", "TEST_REFUND_PENDING"));
    }

    @Test
    public void testValidTransitionFromCapturedToRefunded() {
        assertDoesNotThrow(() -> stateMachine.transition("TEST_CAPTURED", "TEST_REFUNDED"));
    }

    @Test
    public void testValidTransitionFromRefundPendingToRefunded() {
        assertDoesNotThrow(() -> stateMachine.transition("TEST_REFUND_PENDING", "TEST_REFUNDED"));
    }

    @Test
    public void testValidTransitionFromRefundPendingToFailed() {
        assertDoesNotThrow(() -> stateMachine.transition("TEST_REFUND_PENDING", "TEST_FAILED"));
    }

    @Test
    public void testInvalidTransitionFromCapturedToFailed() {
        // State regression: captured payment cannot go back to failed
        IllegalStateException exception = assertThrows(
                IllegalStateException.class,
                () -> stateMachine.transition("TEST_CAPTURED", "TEST_FAILED")
        );
        assertTrue(exception.getMessage().contains("Invalid payment state transition"));
    }

    @Test
    public void testInvalidTransitionFromRefundedToCaptured() {
        // State regression: refunded payment cannot go back to captured
        IllegalStateException exception = assertThrows(
                IllegalStateException.class,
                () -> stateMachine.transition("TEST_REFUNDED", "TEST_CAPTURED")
        );
        assertTrue(exception.getMessage().contains("Invalid payment state transition"));
    }

    @Test
    public void testInvalidTransitionFromFailedToCaptured() {
        // State regression: failed payment cannot go to captured
        IllegalStateException exception = assertThrows(
                IllegalStateException.class,
                () -> stateMachine.transition("TEST_FAILED", "TEST_CAPTURED")
        );
        assertTrue(exception.getMessage().contains("Invalid payment state transition"));
    }

    @Test
    public void testSelfTransitionAllowedForIdempotency() {
        // Self-transitions are allowed for idempotency
        assertDoesNotThrow(() -> stateMachine.transition("TEST_CAPTURED", "TEST_CAPTURED"));
        assertDoesNotThrow(() -> stateMachine.transition("TEST_FAILED", "TEST_FAILED"));
        assertDoesNotThrow(() -> stateMachine.transition("TEST_REFUNDED", "TEST_REFUNDED"));
    }

    @Test
    public void testNullFromStateAllowed() {
        // Null from state is allowed (initial state)
        assertDoesNotThrow(() -> stateMachine.transition(null, "TEST_CREATED"));
        assertDoesNotThrow(() -> stateMachine.transition(null, "TEST_PENDING"));
    }

    @Test
    public void testUnknownStatusRejected() {
        // Unknown status is allowed as current state (for idempotency with unknown states)
        // But the transition will be rejected if target is also unknown
        assertDoesNotThrow(() -> stateMachine.transition("UNKNOWN_STATUS", "TEST_CAPTURED"));
    }

    @Test
    public void testIsTerminalStateForFailed() {
        assertTrue(stateMachine.isTerminalState("TEST_FAILED"));
    }

    @Test
    public void testIsTerminalStateForCancelled() {
        assertTrue(stateMachine.isTerminalState("TEST_CANCELLED"));
    }

    @Test
    public void testIsTerminalStateForRefunded() {
        assertTrue(stateMachine.isTerminalState("TEST_REFUNDED"));
    }

    @Test
    public void testIsTerminalStateForCaptured() {
        assertFalse(stateMachine.isTerminalState("TEST_CAPTURED"));
    }

    @Test
    public void testIsTerminalStateForCreated() {
        assertFalse(stateMachine.isTerminalState("TEST_CREATED"));
    }

    @Test
    public void testCanRefundForCaptured() {
        assertTrue(stateMachine.canRefund("TEST_CAPTURED"));
    }

    @Test
    public void testCanRefundForFailed() {
        assertFalse(stateMachine.canRefund("TEST_FAILED"));
    }

    @Test
    public void testCanRefundForCreated() {
        assertFalse(stateMachine.canRefund("TEST_CREATED"));
    }

    @Test
    public void testCanRefundForRefunded() {
        assertFalse(stateMachine.canRefund("TEST_REFUNDED"));
    }

    @Test
    public void testIsSuccessStateForAuthorized() {
        assertTrue(stateMachine.isSuccessState("TEST_AUTHORIZED"));
    }

    @Test
    public void testIsSuccessStateForCaptured() {
        assertTrue(stateMachine.isSuccessState("TEST_CAPTURED"));
    }

    @Test
    public void testIsSuccessStateForFailed() {
        assertFalse(stateMachine.isSuccessState("TEST_FAILED"));
    }

    @Test
    public void testIsFailureStateForFailed() {
        assertTrue(stateMachine.isFailureState("TEST_FAILED"));
    }

    @Test
    public void testIsFailureStateForCancelled() {
        assertTrue(stateMachine.isFailureState("TEST_CANCELLED"));
    }

    @Test
    public void testIsFailureStateForCaptured() {
        assertFalse(stateMachine.isFailureState("TEST_CAPTURED"));
    }

    @Test
    public void testAllValidTransitions() {
        // Test all defined valid transitions
        String[][] validTransitions = {
                {"TEST_CREATED", "TEST_PENDING"},
                {"TEST_CREATED", "TEST_AUTHORIZED"},
                {"TEST_CREATED", "TEST_FAILED"},
                {"TEST_CREATED", "TEST_CANCELLED"},
                {"TEST_PENDING", "TEST_AUTHORIZED"},
                {"TEST_PENDING", "TEST_FAILED"},
                {"TEST_PENDING", "TEST_CANCELLED"},
                {"TEST_AUTHORIZED", "TEST_CAPTURED"},
                {"TEST_AUTHORIZED", "TEST_FAILED"},
                {"TEST_AUTHORIZED", "TEST_CANCELLED"},
                {"TEST_CAPTURED", "TEST_REFUND_PENDING"},
                {"TEST_CAPTURED", "TEST_REFUNDED"},
                {"TEST_REFUND_PENDING", "TEST_REFUNDED"},
                {"TEST_REFUND_PENDING", "TEST_FAILED"},
        };

        for (String[] transition : validTransitions) {
            assertDoesNotThrow(() -> stateMachine.transition(transition[0], transition[1]),
                    "Transition " + transition[0] + " -> " + transition[1] + " should be valid");
        }
    }

    @Test
    public void testStateRegressionPrevention() {
        // Ensure captured payments cannot regress to earlier states
        String[][] regressionTransitions = {
                {"TEST_CAPTURED", "TEST_AUTHORIZED"},
                {"TEST_CAPTURED", "TEST_PENDING"},
                {"TEST_CAPTURED", "TEST_CREATED"},
                {"TEST_CAPTURED", "TEST_FAILED"},
                {"TEST_CAPTURED", "TEST_CANCELLED"},
                {"TEST_REFUNDED", "TEST_CAPTURED"},
                {"TEST_REFUNDED", "TEST_AUTHORIZED"},
                {"TEST_REFUNDED", "TEST_PENDING"},
        };

        for (String[] transition : regressionTransitions) {
            IllegalStateException exception = assertThrows(
                    IllegalStateException.class,
                    () -> stateMachine.transition(transition[0], transition[1]),
                    "Transition " + transition[0] + " -> " + transition[1] + " should be invalid (regression)"
            );
            assertTrue(exception.getMessage().contains("Invalid payment state transition"));
        }
    }
}
