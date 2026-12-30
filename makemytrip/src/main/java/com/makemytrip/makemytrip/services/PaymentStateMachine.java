package com.makemytrip.makemytrip.services;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.EnumSet;
import java.util.Set;

/**
 * Payment state machine that enforces valid state transitions and prevents state regression.
 * All payment status changes must go through this service to ensure consistency.
 */
@Service
public class PaymentStateMachine {

    private static final Logger logger = LoggerFactory.getLogger(PaymentStateMachine.class);

    public enum PaymentStatus {
        TEST_CREATED,
        TEST_PENDING,
        TEST_AUTHORIZED,
        TEST_CAPTURED,
        TEST_FAILED,
        TEST_CANCELLED,
        TEST_REFUND_PENDING,
        TEST_REFUNDED
    }

    // Valid state transitions
    private static final Set<Transition> VALID_TRANSITIONS = Set.of(
            // Initial state
            new Transition(PaymentStatus.TEST_CREATED, PaymentStatus.TEST_PENDING),
            new Transition(PaymentStatus.TEST_CREATED, PaymentStatus.TEST_AUTHORIZED),
            new Transition(PaymentStatus.TEST_CREATED, PaymentStatus.TEST_FAILED),
            new Transition(PaymentStatus.TEST_CREATED, PaymentStatus.TEST_CANCELLED),

            // From PENDING
            new Transition(PaymentStatus.TEST_PENDING, PaymentStatus.TEST_AUTHORIZED),
            new Transition(PaymentStatus.TEST_PENDING, PaymentStatus.TEST_FAILED),
            new Transition(PaymentStatus.TEST_PENDING, PaymentStatus.TEST_CANCELLED),

            // From AUTHORIZED
            new Transition(PaymentStatus.TEST_AUTHORIZED, PaymentStatus.TEST_CAPTURED),
            new Transition(PaymentStatus.TEST_AUTHORIZED, PaymentStatus.TEST_FAILED),
            new Transition(PaymentStatus.TEST_AUTHORIZED, PaymentStatus.TEST_CANCELLED),

            // From CAPTURED - can only go to refund states (no regression to failed)
            new Transition(PaymentStatus.TEST_CAPTURED, PaymentStatus.TEST_REFUND_PENDING),
            new Transition(PaymentStatus.TEST_CAPTURED, PaymentStatus.TEST_REFUNDED),

            // From REFUND_PENDING
            new Transition(PaymentStatus.TEST_REFUND_PENDING, PaymentStatus.TEST_REFUNDED),
            new Transition(PaymentStatus.TEST_REFUND_PENDING, PaymentStatus.TEST_FAILED),

            // Terminal states - no outgoing transitions
            // TEST_FAILED, TEST_CANCELLED, TEST_REFUNDED are terminal
            new Transition(PaymentStatus.TEST_FAILED, PaymentStatus.TEST_FAILED), // Self-transition allowed for idempotency
            new Transition(PaymentStatus.TEST_CANCELLED, PaymentStatus.TEST_CANCELLED),
            new Transition(PaymentStatus.TEST_REFUNDED, PaymentStatus.TEST_REFUNDED)
    );

    /**
     * Check if a state transition is valid.
     */
    public boolean isValidTransition(PaymentStatus from, PaymentStatus to) {
        if (from == null) {
            // Allow any state as initial state
            return true;
        }

        // Self-transitions are allowed for idempotency
        if (from == to) {
            return true;
        }

        Transition transition = new Transition(from, to);
        boolean isValid = VALID_TRANSITIONS.contains(transition);

        if (!isValid) {
            logger.warn("Invalid payment state transition: {} -> {}", from, to);
        }

        return isValid;
    }

    /**
     * Attempt to transition a payment from one state to another.
     * Throws IllegalStateException if transition is invalid.
     */
    public void transition(String from, String to) {
        PaymentStatus fromStatus = parseStatus(from);
        PaymentStatus toStatus = parseStatus(to);

        if (!isValidTransition(fromStatus, toStatus)) {
            logger.warn("Invalid payment state transition attempted: {} -> {}", from, to);
            throw new IllegalStateException(
                    String.format("Invalid payment state transition: %s -> %s", from, to)
            );
        }

        logger.debug("Payment state transition validated: {} -> {}", from, to);
    }

    /**
     * Check if a status is a terminal state (no further transitions expected).
     */
    public boolean isTerminalState(String status) {
        PaymentStatus paymentStatus = parseStatus(status);
        return paymentStatus == PaymentStatus.TEST_FAILED ||
               paymentStatus == PaymentStatus.TEST_CANCELLED ||
               paymentStatus == PaymentStatus.TEST_REFUNDED;
    }

    /**
     * Check if a status allows refund.
     */
    public boolean canRefund(String status) {
        PaymentStatus paymentStatus = parseStatus(status);
        return paymentStatus == PaymentStatus.TEST_CAPTURED;
    }

    /**
     * Check if a status is a successful payment state.
     */
    public boolean isSuccessState(String status) {
        PaymentStatus paymentStatus = parseStatus(status);
        return paymentStatus == PaymentStatus.TEST_AUTHORIZED ||
               paymentStatus == PaymentStatus.TEST_CAPTURED;
    }

    /**
     * Check if a status is a failure state.
     */
    public boolean isFailureState(String status) {
        PaymentStatus paymentStatus = parseStatus(status);
        return paymentStatus == PaymentStatus.TEST_FAILED ||
               paymentStatus == PaymentStatus.TEST_CANCELLED;
    }

    /**
     * Parse string status to enum.
     */
    private PaymentStatus parseStatus(String status) {
        if (status == null) {
            return null;
        }
        try {
            return PaymentStatus.valueOf(status);
        } catch (IllegalArgumentException e) {
            logger.warn("Unknown payment status: {}", status);
            return null;
        }
    }

    /**
     * Transition record for validation.
     */
    private record Transition(PaymentStatus from, PaymentStatus to) {}
}
