require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('./config/db');

async function seed() {
    const conn = await pool.getConnection();
    try {
        console.log('🗑️  Clearing existing data...');
        await conn.query('SET FOREIGN_KEY_CHECKS = 0');
        await conn.query('TRUNCATE TABLE approval_logs');
        await conn.query('TRUNCATE TABLE approval_steps');
        await conn.query('TRUNCATE TABLE expenses');
        await conn.query('TRUNCATE TABLE rules');
        await conn.query('TRUNCATE TABLE users');
        await conn.query('TRUNCATE TABLE companies');
        await conn.query('SET FOREIGN_KEY_CHECKS = 1');

        // ─── COMPANIES ───
        console.log('\n🏢 Creating companies...');
        const [c1] = await conn.query(
            `INSERT INTO companies (name, country, currency_code) VALUES (?, ?, ?)`,
            ['BailGadi Technologies', 'India', 'INR']
        );
        const companyId = c1.insertId;
        console.log(`  ✅ BailGadi Technologies (id: ${companyId})`);

        // ─── USERS ───
        console.log('\n👤 Creating users...');
        const password = await bcrypt.hash('Test@123', 10);

        // Admin
        const [adminRes] = await conn.query(
            `INSERT INTO users (company_id, name, email, password, role, manager_id, is_manager_approver)
       VALUES (?, ?, ?, ?, ?, NULL, FALSE)`,
            [companyId, 'Rajesh Kumar', 'admin@bailgadi.com', password, 'admin']
        );
        const adminId = adminRes.insertId;
        console.log(`  ✅ Admin:    Rajesh Kumar   | admin@bailgadi.com    | id: ${adminId}`);

        // Manager
        const [mgrRes] = await conn.query(
            `INSERT INTO users (company_id, name, email, password, role, manager_id, is_manager_approver)
       VALUES (?, ?, ?, ?, ?, ?, FALSE)`,
            [companyId, 'Priya Sharma', 'manager@bailgadi.com', password, 'manager', adminId]
        );
        const managerId = mgrRes.insertId;
        console.log(`  ✅ Manager:  Priya Sharma   | manager@bailgadi.com  | id: ${managerId}`);

        // Employees
        const [emp1Res] = await conn.query(
            `INSERT INTO users (company_id, name, email, password, role, manager_id, is_manager_approver)
       VALUES (?, ?, ?, ?, ?, ?, TRUE)`,
            [companyId, 'Amit Patel', 'employee@bailgadi.com', password, 'employee', managerId]
        );
        const emp1Id = emp1Res.insertId;
        console.log(`  ✅ Employee: Amit Patel     | employee@bailgadi.com | id: ${emp1Id}`);

        const [emp2Res] = await conn.query(
            `INSERT INTO users (company_id, name, email, password, role, manager_id, is_manager_approver)
       VALUES (?, ?, ?, ?, ?, ?, TRUE)`,
            [companyId, 'Sneha Reddy', 'sneha@bailgadi.com', password, 'employee', managerId]
        );
        const emp2Id = emp2Res.insertId;
        console.log(`  ✅ Employee: Sneha Reddy    | sneha@bailgadi.com    | id: ${emp2Id}`);

        // ─── APPROVAL RULE ───
        console.log('\n📋 Creating approval rule...');
        const [ruleRes] = await conn.query(
            `INSERT INTO rules (company_id, name, type, threshold, specific_approver_id, is_active)
       VALUES (?, ?, ?, ?, ?, TRUE)`,
            [companyId, 'Default Sequential', 'sequential', null, null]
        );
        console.log(`  ✅ Rule: "Default Sequential" (id: ${ruleRes.insertId})`);

        // ─── EXPENSES ───
        console.log('\n💰 Creating expenses...');
        const now = new Date();
        const expenses = [
            // ── Expense 1: APPROVED (full flow done) ──
            {
                user_id: emp1Id, company_id: companyId,
                amount: 4500.00, currency_code: 'INR', amount_in_base: 4500.00,
                category: 'travel', description: 'Train tickets Mumbai to Pune for client meeting',
                date: '2026-03-15', receipt_text: 'Indian Railways PNR: 4523187654 Amount: Rs 4500',
                status: 'approved',
            },
            // ── Expense 2: APPROVED ──
            {
                user_id: emp1Id, company_id: companyId,
                amount: 1200.00, currency_code: 'INR', amount_in_base: 1200.00,
                category: 'food', description: 'Team lunch during project kickoff',
                date: '2026-03-18', receipt_text: 'Restaurant: Spice Garden, Bill No: 3842',
                status: 'approved',
            },
            // ── Expense 3: REJECTED ──
            {
                user_id: emp1Id, company_id: companyId,
                amount: 25000.00, currency_code: 'INR', amount_in_base: 25000.00,
                category: 'equipment', description: 'Mechanical keyboard - Keychron K8 Pro',
                date: '2026-03-20', receipt_text: 'Amazon.in Order #402-1234567-8901234',
                status: 'rejected',
            },
            // ── Expense 4: PENDING (waiting for manager approval) ──
            {
                user_id: emp1Id, company_id: companyId,
                amount: 8500.00, currency_code: 'INR', amount_in_base: 8500.00,
                category: 'accommodation', description: 'Hotel stay for Bangalore conference (2 nights)',
                date: '2026-03-25', receipt_text: 'OYO Rooms Booking #BLR-98765',
                status: 'pending',
            },
            // ── Expense 5: PENDING (waiting for manager approval) ──
            {
                user_id: emp1Id, company_id: companyId,
                amount: 75.00, currency_code: 'USD', amount_in_base: 6250.00,
                category: 'other', description: 'Annual Figma subscription renewal',
                date: '2026-03-26', receipt_text: 'Figma Inc. Invoice #FIG-2026-0342',
                status: 'pending',
            },
            // ── Expense 6: Employee 2 – APPROVED ──
            {
                user_id: emp2Id, company_id: companyId,
                amount: 3200.00, currency_code: 'INR', amount_in_base: 3200.00,
                category: 'travel', description: 'Uber rides for office commute (March week 3)',
                date: '2026-03-21', receipt_text: 'Uber Receipts: 5 rides total ₹3200',
                status: 'approved',
            },
            // ── Expense 7: Employee 2 – PENDING ──
            {
                user_id: emp2Id, company_id: companyId,
                amount: 1800.00, currency_code: 'INR', amount_in_base: 1800.00,
                category: 'food', description: 'Client dinner at Taj Vivanta',
                date: '2026-03-27', receipt_text: 'Taj Vivanta Bill #TV-4521 Amount: ₹1800',
                status: 'pending',
            },
            // ── Expense 8: Employee 2 – REJECTED ──
            {
                user_id: emp2Id, company_id: companyId,
                amount: 45000.00, currency_code: 'INR', amount_in_base: 45000.00,
                category: 'equipment', description: 'Standing desk for home office',
                date: '2026-03-10', receipt_text: 'Flipkart Order #OD123456789',
                status: 'rejected',
            },
        ];

        const expenseIds = [];
        for (const e of expenses) {
            const [res] = await conn.query(
                `INSERT INTO expenses (user_id, company_id, amount, currency_code, amount_in_base, category, description, date, receipt_text, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [e.user_id, e.company_id, e.amount, e.currency_code, e.amount_in_base,
                e.category, e.description, e.date, e.receipt_text, e.status]
            );
            expenseIds.push(res.insertId);
            console.log(`  ✅ #${res.insertId} | ₹${e.amount_in_base} | ${e.category.padEnd(15)} | ${e.status.padEnd(8)} | ${e.description.substring(0, 40)}`);
        }

        // ─── APPROVAL STEPS & LOGS ───
        console.log('\n✍️  Creating approval steps and logs...');

        // Approvers in sequence: manager first (since is_manager_approver), then admin
        const approvers = [
            { id: managerId, name: 'Priya Sharma' },
            { id: adminId, name: 'Rajesh Kumar' },
        ];

        // Expense 1 (approved): both approved
        for (let i = 0; i < approvers.length; i++) {
            await conn.query(
                `INSERT INTO approval_steps (expense_id, approver_id, sequence, status, comment, acted_at) VALUES (?, ?, ?, ?, ?, ?)`,
                [expenseIds[0], approvers[i].id, i + 1, 'approved', 'Looks good, approved.', new Date('2026-03-16')]
            );
            await conn.query(
                `INSERT INTO approval_logs (expense_id, approver_id, action, comment) VALUES (?, ?, ?, ?)`,
                [expenseIds[0], approvers[i].id, 'approved', 'Looks good, approved.']
            );
        }
        console.log('  ✅ Expense #' + expenseIds[0] + ': Both approvers approved');

        // Expense 2 (approved): both approved
        for (let i = 0; i < approvers.length; i++) {
            await conn.query(
                `INSERT INTO approval_steps (expense_id, approver_id, sequence, status, comment, acted_at) VALUES (?, ?, ?, ?, ?, ?)`,
                [expenseIds[1], approvers[i].id, i + 1, 'approved', 'Valid expense.', new Date('2026-03-19')]
            );
            await conn.query(
                `INSERT INTO approval_logs (expense_id, approver_id, action, comment) VALUES (?, ?, ?, ?)`,
                [expenseIds[1], approvers[i].id, 'approved', 'Valid expense.']
            );
        }
        console.log('  ✅ Expense #' + expenseIds[1] + ': Both approvers approved');

        // Expense 3 (rejected): manager rejected
        await conn.query(
            `INSERT INTO approval_steps (expense_id, approver_id, sequence, status, comment, acted_at) VALUES (?, ?, ?, ?, ?, ?)`,
            [expenseIds[2], managerId, 1, 'rejected', 'Equipment not pre-approved. Please submit purchase request first.', new Date('2026-03-21')]
        );
        await conn.query(
            `INSERT INTO approval_steps (expense_id, approver_id, sequence, status) VALUES (?, ?, ?, ?)`,
            [expenseIds[2], adminId, 2, 'waiting']
        );
        await conn.query(
            `INSERT INTO approval_logs (expense_id, approver_id, action, comment) VALUES (?, ?, ?, ?)`,
            [expenseIds[2], managerId, 'rejected', 'Equipment not pre-approved. Please submit purchase request first.']
        );
        console.log('  ✅ Expense #' + expenseIds[2] + ': Rejected by manager');

        // Expense 4 (pending): waiting for manager (step 1 waiting)
        await conn.query(
            `INSERT INTO approval_steps (expense_id, approver_id, sequence, status) VALUES (?, ?, ?, ?)`,
            [expenseIds[3], managerId, 1, 'waiting']
        );
        await conn.query(
            `INSERT INTO approval_steps (expense_id, approver_id, sequence, status) VALUES (?, ?, ?, ?)`,
            [expenseIds[3], adminId, 2, 'waiting']
        );
        console.log('  ✅ Expense #' + expenseIds[3] + ': Pending — waiting for manager');

        // Expense 5 (pending): waiting for manager
        await conn.query(
            `INSERT INTO approval_steps (expense_id, approver_id, sequence, status) VALUES (?, ?, ?, ?)`,
            [expenseIds[4], managerId, 1, 'waiting']
        );
        await conn.query(
            `INSERT INTO approval_steps (expense_id, approver_id, sequence, status) VALUES (?, ?, ?, ?)`,
            [expenseIds[4], adminId, 2, 'waiting']
        );
        console.log('  ✅ Expense #' + expenseIds[4] + ': Pending — waiting for manager');

        // Expense 6 (approved - emp2): both approved
        for (let i = 0; i < approvers.length; i++) {
            await conn.query(
                `INSERT INTO approval_steps (expense_id, approver_id, sequence, status, comment, acted_at) VALUES (?, ?, ?, ?, ?, ?)`,
                [expenseIds[5], approvers[i].id, i + 1, 'approved', 'Approved.', new Date('2026-03-22')]
            );
            await conn.query(
                `INSERT INTO approval_logs (expense_id, approver_id, action, comment) VALUES (?, ?, ?, ?)`,
                [expenseIds[5], approvers[i].id, 'approved', 'Approved.']
            );
        }
        console.log('  ✅ Expense #' + expenseIds[5] + ': Both approvers approved');

        // Expense 7 (pending - emp2): waiting for manager
        await conn.query(
            `INSERT INTO approval_steps (expense_id, approver_id, sequence, status) VALUES (?, ?, ?, ?)`,
            [expenseIds[6], managerId, 1, 'waiting']
        );
        await conn.query(
            `INSERT INTO approval_steps (expense_id, approver_id, sequence, status) VALUES (?, ?, ?, ?)`,
            [expenseIds[6], adminId, 2, 'waiting']
        );
        console.log('  ✅ Expense #' + expenseIds[6] + ': Pending — waiting for manager');

        // Expense 8 (rejected - emp2): manager rejected
        await conn.query(
            `INSERT INTO approval_steps (expense_id, approver_id, sequence, status, comment, acted_at) VALUES (?, ?, ?, ?, ?, ?)`,
            [expenseIds[7], managerId, 1, 'rejected', 'Home office furniture requires VP approval above ₹30,000.', new Date('2026-03-11')]
        );
        await conn.query(
            `INSERT INTO approval_steps (expense_id, approver_id, sequence, status) VALUES (?, ?, ?, ?)`,
            [expenseIds[7], adminId, 2, 'waiting']
        );
        await conn.query(
            `INSERT INTO approval_logs (expense_id, approver_id, action, comment) VALUES (?, ?, ?, ?)`,
            [expenseIds[7], managerId, 'rejected', 'Home office furniture requires VP approval above ₹30,000.']
        );
        console.log('  ✅ Expense #' + expenseIds[7] + ': Rejected by manager');

        // ─── SUMMARY ───
        console.log('\n' + '='.repeat(55));
        console.log('  🎉  DEMO DATA SEEDED SUCCESSFULLY!');
        console.log('='.repeat(55));
        console.log('\n📊 Summary:');
        console.log('  • 1 Company: BailGadi Technologies');
        console.log('  • 4 Users (admin, manager, 2 employees)');
        console.log('  • 8 Expenses (3 approved, 3 pending, 2 rejected)');
        console.log('  • 16 Approval steps');
        console.log('  • 10 Approval log entries');
        console.log('  • 1 Approval rule (sequential)');
        console.log('\n🔑 Login Credentials (all use password: Test@123):');
        console.log('  ┌──────────┬──────────────────────────┐');
        console.log('  │ Role     │ Email                    │');
        console.log('  ├──────────┼──────────────────────────┤');
        console.log('  │ Admin    │ admin@bailgadi.com       │');
        console.log('  │ Manager  │ manager@bailgadi.com     │');
        console.log('  │ Employee │ employee@bailgadi.com    │');
        console.log('  │ Employee │ sneha@bailgadi.com       │');
        console.log('  └──────────┴──────────────────────────┘');
        console.log('\n💡 Manager has 3 pending expenses to approve/reject.');
        console.log('');

    } finally {
        conn.release();
        await pool.end();
    }
}

seed().catch(err => {
    console.error('❌ Seed failed:', err);
    process.exit(1);
});
