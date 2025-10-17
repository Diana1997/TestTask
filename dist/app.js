"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.maxSumTwoNoOverlap = maxSumTwoNoOverlap;
/**
 * Returns the maximum sum of two non-overlapping subarrays
 * with lengths `firstLen` and `secondLen`.
 *
 * Strategy:
 *  - Evaluate both orders and take the maximum:
 *      (firstLen before secondLen) and (secondLen before firstLen).
 *  - For a fixed order, slide two windows in lockstep:
 *      keep the rolling sum of the right window and the best prefix sum
 *      for the left window (bestLeft).
 *
 * Complexity:
 *  - Time:  O(n)
 *  - Space: O(1)
 */
function maxSumTwoNoOverlap(nums, firstLen, secondLen) {
    validateInputs(nums, firstLen, secondLen);
    return Math.max(maxWithOrder(nums, firstLen, secondLen), maxWithOrder(nums, secondLen, firstLen));
}
/**
 * Computes the best sum when an array of length `leftLen`
 * must appear strictly before an array of length `rightLen`.
 */
function maxWithOrder(nums, leftLen, rightLen) {
    const n = nums.length;
    // Sum for the initial left window [0..leftLen-1]
    let leftSum = 0;
    for (let i = 0; i < leftLen; i++)
        leftSum += nums[i];
    // Sum for the initial right window [leftLen..leftLen+rightLen-1]
    let rightSum = 0;
    for (let i = leftLen; i < leftLen + rightLen; i++)
        rightSum += nums[i];
    let bestLeft = leftSum;
    let bestTotal = bestLeft + rightSum;
    // Slide both windows together to maintain non-overlap
    for (let rightEnd = leftLen + rightLen; rightEnd < n; rightEnd++) {
        // Advance right window: [rightEnd - rightLen + 1 .. rightEnd]
        rightSum += nums[rightEnd] - nums[rightEnd - rightLen];
        // Advance left window so it remains immediately before the right window
        const newLeftEnd = rightEnd - rightLen;
        const oldLeftStart = newLeftEnd - leftLen;
        leftSum += nums[newLeftEnd] - nums[oldLeftStart];
        if (leftSum > bestLeft)
            bestLeft = leftSum;
        const candidate = bestLeft + rightSum;
        if (candidate > bestTotal)
            bestTotal = candidate;
    }
    return bestTotal;
}
function validateInputs(nums, firstLen, secondLen) {
    if (!Array.isArray(nums) || nums.length === 0) {
        throw new Error("nums must be a non-empty array");
    }
    if (!Number.isInteger(firstLen) || !Number.isInteger(secondLen) || firstLen <= 0 || secondLen <= 0) {
        throw new Error("firstLen and secondLen must be positive integers");
    }
    if (firstLen + secondLen > nums.length) {
        throw new Error("firstLen + secondLen must be <= nums.length");
    }
}
console.log("Example 1:", maxSumTwoNoOverlap([0, 6, 5, 2, 2, 5, 1, 9, 4], 1, 2)); // 20
console.log("Example 2:", maxSumTwoNoOverlap([3, 8, 1, 3, 2, 1, 8, 9, 0], 3, 2)); // 29
console.log("Example 3:", maxSumTwoNoOverlap([2, 1, 5, 6, 0, 9, 5, 0, 3, 8], 4, 3)); // 31
