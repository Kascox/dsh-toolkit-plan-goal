window.__ModuleLoader__.load({
  id: 'dsh-toolkit-plan-goal',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const ns = 'planGoal';
    const DEFAULT_MAX_GOAL_ROUNDS = 50;

    const zh = {
      execute: '以目标模式执行',
      busy: '正在进入目标模式…',
      hint: '把这份计划创建为持久目标并批准。本轮结束后会自动续行，直到目标完成或需要人工处理。',
      stale: '这份计划已不在待审状态。',
      goalExists: '当前会话已有未完成的目标。请先完成或清除它，再以目标模式执行计划。',
      failed: '操作失败：',
      rollbackFailed: '批准失败，且未能清除刚创建的目标。请在目标栏里清除它后再试。',
    };
    const en = {
      execute: 'Execute as goal',
      busy: 'Starting goal mode…',
      hint: 'Create a persistent goal from this plan and approve it. Goal rounds continue until the objective is complete or needs a human.',
      stale: 'This plan is no longer awaiting review.',
      goalExists: 'This session already has an unfinished goal. Complete or clear it before executing the plan as a goal.',
      failed: 'Action failed: ',
      rollbackFailed: 'Approval failed and the new goal could not be cleared. Clear it from the goal bar and try again.',
    };

    const css = `
      .plan-goal-action { display:inline-flex; align-items:center; gap:8px; flex-wrap:wrap; }
      .plan-goal-action-button { display:inline-flex; align-items:center; gap:4px; padding:2px 9px; font:inherit; font-size:12px; line-height:20px; color:var(--dsw-alias-brand-primary); background:transparent; border:1px solid currentColor; border-radius:8px; cursor:pointer; white-space:nowrap; }
      .plan-goal-action-button:enabled:hover { background:var(--dsw-alias-bg-layer-2); }
      .plan-goal-action-button:disabled { opacity:.55; cursor:default; }
      .plan-goal-action-error { font-size:12px; line-height:18px; color:var(--dsw-alias-state-error-primary); max-width:340px; }
    `;

    function message(cause) {
      return cause instanceof Error ? cause.message : String(cause);
    }

    function firstHeading(plan) {
      for (const line of plan.split('\n')) {
        const match = /^#{1,6}\s+(.+?)\s*$/.exec(line);
        if (match) return match[1];
      }
      return '';
    }

    function maxGoalRoundsFor(config) {
      const field = config && config.maxGoalRounds;
      const value = field !== null && typeof field === 'object' && typeof field.get === 'function'
        ? field.get()
        : field;
      return Number.isSafeInteger(value) && value > 0 ? value : DEFAULT_MAX_GOAL_ROUNDS;
    }

    function objectiveFor(plan) {
      const text = plan.trim();
      const title = firstHeading(text);
      return title === ''
        ? `执行已批准的计划并完成全部验收标准。\n\n${text}`
        : `执行已批准的计划《${title}》并完成全部验收标准。\n\n${text}`;
    }

    return {
      inject: ['slots', 'remote', 'remote.goals', 'uiSession', 'locale'],
      apply(ctx, config) {
        ctx.effect(() => ctx.locale.register(ns, { zh, en }), 'plan-goal: dictionaries');
        const boundT = ctx.locale.bind(ns);

        async function runGoalMode(sessionId, review, requestKey) {
          const t = boundT;
          const pending = ctx.uiSession.pendingInteractions.getSnapshot().get(sessionId);
          if (pending === undefined || pending.kind !== 'plan-review' || pending.key !== requestKey) {
            return { ok: false, error: t('stale') };
          }
          if (typeof pending.answer !== 'function') {
            return { ok: false, error: t('failed') + 'no answer channel' };
          }
          let created;
          try {
            created = await ctx.remote.goals.create(sessionId, {
              objective: objectiveFor(review.plan),
              maxGoalRounds: maxGoalRoundsFor(config),
            });
          } catch (cause) {
            return { ok: false, error: t('failed') + message(cause) };
          }
          if (created === undefined || created.ok !== true) {
            const failure = (created && created.error) || {};
            if (failure.code === 'GOAL_ALREADY_EXISTS'
              || /already exists/i.test(typeof failure.message === 'string' ? failure.message : '')) {
              return { ok: false, error: t('goalExists') };
            }
            return { ok: false, error: t('failed') + (failure.message || failure.code || 'unknown error') };
          }
          try {
            await pending.answer({
              answers: [{ id: review.id, selected: [review.approve.label] }],
            });
            return { ok: true };
          } catch (cause) {
            let rolledBack = false;
            const ref = created.value && created.value.ref;
            if (ref !== undefined) {
              try {
                const cleared = await ctx.remote.goals.clear(sessionId, ref);
                rolledBack = cleared !== undefined && cleared.ok === true;
              } catch {}
            }
            return {
              ok: false,
              error: rolledBack ? t('failed') + message(cause) : t('rollbackFailed'),
            };
          }
        }

        function GoalModeAction(props) {
          const t = typeof props.t === 'function' ? props.t : boundT;
          const { review, requestKey, runGoalMode: run } = props;
          const [busy, setBusy] = React.useState(false);
          const [error, setError] = React.useState('');
          const lock = React.useRef(false);

          async function click() {
            if (lock.current) return;
            lock.current = true;
            setBusy(true);
            setError('');
            let outcome;
            try {
              outcome = await run(review, requestKey);
            } catch (cause) {
              outcome = { ok: false, error: t('failed') + message(cause) };
            }
            if (outcome && outcome.ok) return;
            lock.current = false;
            setBusy(false);
            setError((outcome && outcome.error) || t('failed'));
          }

          const icon = h('svg', {
            width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true,
          },
          h('circle', { cx: 8, cy: 8, r: 5.4, stroke: 'currentColor', strokeWidth: 1.4 }),
          h('circle', { cx: 8, cy: 8, r: 1.5, fill: 'currentColor' }),
          h('path', { d: 'M8 0.9v2.3M8 12.8v2.3M0.9 8h2.3M12.8 8h2.3', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' }));

          return h('span', { className: 'plan-goal-action' },
            h('style', null, css),
            h('button', {
              type: 'button',
              className: 'plan-goal-action-button',
              disabled: busy,
              'aria-busy': busy,
              title: t('hint'),
              onClick: click,
            }, icon, busy ? t('busy') : t('execute')),
            error !== '' && h('span', { className: 'plan-goal-action-error', role: 'alert' }, error));
        }

        ctx.slots.inject('conversation.plan-review.actions', () => ctx.slots.register({
          name: 'conversation.plan-review.actions',
          id: 'dsh-plan-goal',
          order: 5,
          locale: ns,
          inject: sessionId => ({
            runGoalMode: (review, requestKey) => runGoalMode(sessionId, review, requestKey),
          }),
        }, GoalModeAction));
      },
    };
  },
});
