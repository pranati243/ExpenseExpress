/** Plain explanation of wishlist items and piggy banks. Open until you have a goal, then tucked away. */
export default function GoalsGuide({ startOpen }: { startOpen: boolean }) {
  return (
    <details className="guide" open={startOpen}>
      <summary>How wishlist and piggy banks work</summary>
      <div className="guide-body">
        <p>Think of each goal as a labelled jar. Putting money in doesn't move it out of your bank. It only lowers <b>Free to spend</b>, so you know that part is taken.</p>

        <h3>Wishlist: one thing you want to buy</h3>
        <ol>
          <li>Add it with its price, like headphones for ₹2,000.</li>
          <li>Tap it and use <b>Put in</b> whenever you have some to spare.</li>
          <li>Once it's full, tap <b>Buy it</b>. The spend is logged for you and doesn't use up your monthly limit.</li>
        </ol>

        <h3>Piggy bank: long-term saving</h3>
        <ol>
          <li>Start one for something big, like a laptop or a rainy day. A goal amount and date are optional.</li>
          <li>With both set, you'll see how much to put in each month.</li>
          <li>It can also pay for a trip: choose it when you create or edit the trip.</li>
        </ol>

        <p>Changed your mind? <b>Take out</b> makes the money free to spend again. When a month ends with money saved, its wrap-up suggests how to share it between your goals.</p>
      </div>
    </details>
  );
}
