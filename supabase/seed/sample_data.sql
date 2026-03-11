-- Sample Test Scenario
insert into test_scenarios (id, name, description) values
('550e8400-e29b-41d4-a716-446655440000', 'Login Test', 'Test login functionality with valid credentials');

-- Sample Test Steps
insert into test_steps (scenario_id, step_order, action, url, selector, value) values
('550e8400-e29b-41d4-a716-446655440000', 0, 'goto', '/login', null, null),
('550e8400-e29b-41d4-a716-446655440000', 1, 'fill', null, '#username', 'admin'),
('550e8400-e29b-41d4-a716-446655440000', 2, 'fill', null, '#password', 'admin123'),
('550e8400-e29b-41d4-a716-446655440000', 3, 'click', null, 'button[type="submit"]', null),
('550e8400-e29b-41d4-a716-446655440000', 4, 'assert', null, '#dashboard', null);
