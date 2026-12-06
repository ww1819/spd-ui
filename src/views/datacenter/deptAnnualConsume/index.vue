<template>
  <div class="app-container list-page first-inventory-page yj-stmt-query">
    <div class="form-fields-container list-query-panel">
      <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" class="query-form">
        <el-row :gutter="16" class="query-row-first">
          <el-col :span="24" class="query-row-first-inner">
            <div class="query-select-wrapper more-search-select-wrap apply-query-field">
              <SelectWarehouse
                v-model="queryParams.warehouseId"
                :excludeWarehouseType="['高值', '设备']"
                clearable
                placeholder="仓库"
              />
            </div>
            <div class="query-select-wrapper more-search-select-wrap apply-query-field">
              <SelectDepartment
                v-model="queryParams.departmentId"
                :finance-pick-mode="true"
                clearable
                field-placeholder="科室"
              />
            </div>
            <div class="query-select-wrapper more-search-select-wrap apply-query-field">
              <SelectWarehouseCategory
                v-model="queryParams.warehouseCategoryId"
                clearable
                placeholder="库房分类"
              />
            </div>
            <el-form-item label="查询年份" class="query-item-inline query-year-form-item">
              <el-date-picker
                v-model="queryParams.year"
                type="year"
                value-format="yyyy"
                format="yyyy"
                placeholder="查询年份"
                clearable
                class="query-year-picker"
              />
            </el-form-item>
            <div class="query-actions">
              <el-button type="primary" size="small" icon="el-icon-search" class="spd-btn spd-btn--primary" @click="handleQuery">搜索</el-button>
            </div>
          </el-col>
        </el-row>
      </el-form>
    </div>

    <el-row :gutter="0" class="list-toolbar ctk-list-toolbar">
      <div class="list-toolbar-left">
        <el-button type="warning" size="small" icon="el-icon-download" class="spd-btn" @click="handleExport">导出</el-button>
        <el-button type="primary" size="small" icon="el-icon-printer" class="spd-btn spd-btn--primary" @click="handlePrint">打印</el-button>
      </div>
    </el-row>

    <div class="table-container" ref="tablePanel">
      <el-table
        ref="reportTable"
        class="yj-stmt-main-table"
        v-loading="loading"
        :data="inventoryList"
        :height="tableHeight"
        show-summary
        :summary-method="getTotalSummaries"
        border
        stripe
        :default-sort="{ prop: 'amount', order: 'descending' }"
        @selection-change="handleSelectionChange"
      >
        <el-table-column
          type="selection"
          width="48"
          align="center"
          header-align="center"
          class-name="yj-select-col col-serial-center"
        />
        <el-table-column
          label="序号"
          width="48"
          align="center"
          header-align="center"
          class-name="yj-index-col col-serial-center"
          show-overflow-tooltip
        >
          <template slot-scope="scope">
            <span class="col-serial-center-text">{{ (queryParams.pageNum - 1) * queryParams.pageSize + scope.$index + 1 }}</span>
          </template>
        </el-table-column>
        <el-table-column
          label="科室编码"
          align="center"
          header-align="center"
          prop="department_code"
          min-width="108"
          sortable
          :sort-method="sortDeptCode"
          show-overflow-tooltip
          resizable
        />
        <el-table-column label="科室名称" align="center" header-align="center" prop="department_name" min-width="108" show-overflow-tooltip resizable />
        <el-table-column
          v-for="col in monthColumns"
          :key="col.prop"
          :label="col.label"
          :prop="col.prop"
          align="center"
          header-align="center"
          min-width="108"
          show-overflow-tooltip
          resizable
        >
          <template slot-scope="scope">
            <span>{{ formatMoney(scope.row[col.prop]) }}</span>
          </template>
        </el-table-column>
        <el-table-column
          label="金额"
          align="center"
          header-align="center"
          prop="amount"
          min-width="108"
          sortable
          :sort-method="sortAmount"
          show-overflow-tooltip
          resizable
        >
          <template slot-scope="scope">
            <span>{{ formatMoney(scope.row.amount) }}</span>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div class="pagination-wrapper">
      <div class="pagination-container">
        <el-pagination
          background
          :current-page="queryParams.pageNum"
          :page-size="queryParams.pageSize"
          :page-sizes="[50, 100, 200]"
          :total="total"
          :pager-count="7"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </div>
  </div>
</template>

<script>
import { listDeptAnnualConsume } from "@/api/datacenter/deptAnnualConsume";
import SelectWarehouse from "@/components/SelectModel/SelectWarehouse";
import SelectDepartment from "@/components/SelectModel/SelectDepartment";
import SelectWarehouseCategory from "@/components/SelectModel/SelectWarehouseCategory";
import { exportPreviewRowsToXlsx } from "@/utils/importPreviewExport";

const MONTH_COLUMNS = [
  { prop: "month_01", label: "一月" },
  { prop: "month_02", label: "二月" },
  { prop: "month_03", label: "三月" },
  { prop: "month_04", label: "四月" },
  { prop: "month_05", label: "五月" },
  { prop: "month_06", label: "六月" },
  { prop: "month_07", label: "七月" },
  { prop: "month_08", label: "八月" },
  { prop: "month_09", label: "九月" },
  { prop: "month_10", label: "十月" },
  { prop: "month_11", label: "十一月" },
  { prop: "month_12", label: "十二月" }
];

const SUM_AMT_PROPS = MONTH_COLUMNS.map((c) => c.prop).concat(["amount"]);

function currentYear() {
  return String(new Date().getFullYear());
}

function escapeHtml(val) {
  return String(val == null ? "" : val)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export default {
  name: "DeptAnnualConsume",
  components: { SelectWarehouse, SelectDepartment, SelectWarehouseCategory },
  data() {
    return {
      loading: false,
      tableHeight: 400,
      total: 0,
      inventoryList: [],
      selectedRows: [],
      grandTotalSums: {},
      monthColumns: MONTH_COLUMNS,
      queryParams: {
        pageNum: 1,
        pageSize: 100,
        warehouseId: null,
        departmentId: null,
        warehouseCategoryId: null,
        year: currentYear()
      }
    };
  },
  mounted() {
    document.body.classList.add("inventory-query-fixed");
    this.$nextTick(() => {
      this.updateTableHeight();
      setTimeout(() => this.updateTableHeight(), 80);
      requestAnimationFrame(() => this.getList());
    });
    window.addEventListener("resize", this.updateTableHeight);
  },
  activated() {
    document.body.classList.add("inventory-query-fixed");
    this.$nextTick(() => this.updateTableHeight());
  },
  deactivated() {
    document.body.classList.remove("inventory-query-fixed");
  },
  beforeDestroy() {
    document.body.classList.remove("inventory-query-fixed");
    window.removeEventListener("resize", this.updateTableHeight);
  },
  methods: {
    updateTableHeight() {
      this.$nextTick(() => {
        const panel = this.$refs.tablePanel;
        if (!panel) return;
        const h = Math.floor(panel.clientHeight);
        if (h > 120) {
          this.tableHeight = h;
          this.$nextTick(() => {
            if (this.$refs.reportTable && this.$refs.reportTable.doLayout) {
              this.$refs.reportTable.doLayout();
            }
          });
        }
      });
    },
    formatMoney(val) {
      if (val === null || val === undefined || val === "") {
        return "";
      }
      const n = Number(val);
      if (Number.isNaN(n) || n === 0) {
        return "";
      }
      return n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    },
    formatSummaryMoney(val) {
      const n = Number(val);
      if (val === null || val === undefined || val === "" || Number.isNaN(n)) {
        return "0.00";
      }
      return n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    },
    buildQuery() {
      const year = this.queryParams.year ? String(this.queryParams.year).trim() : "";
      return {
        pageNum: this.queryParams.pageNum,
        pageSize: this.queryParams.pageSize,
        beginDate: year ? `${year}-01-01 00:00:00` : undefined,
        endDate: year ? `${year}-12-31 23:59:59` : undefined,
        warehouseId: this.queryParams.warehouseId || undefined,
        departmentId: this.queryParams.departmentId || undefined,
        warehouseCategoryId: this.queryParams.warehouseCategoryId || undefined
      };
    },
    pick(row, keys) {
      if (!row || typeof row !== "object") return null;
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (row[k] !== undefined && row[k] !== null) return row[k];
      }
      return null;
    },
    sortDeptCode(a, b) {
      const ca = String((a && a.department_code) || "").trim();
      const cb = String((b && b.department_code) || "").trim();
      const na = Number(ca);
      const nb = Number(cb);
      if (ca !== "" && cb !== "" && !Number.isNaN(na) && !Number.isNaN(nb)) {
        return na - nb;
      }
      return ca.localeCompare(cb, "zh");
    },
    sortAmount(a, b) {
      const na = Number(a && a.amount);
      const nb = Number(b && b.amount);
      return (Number.isNaN(na) ? 0 : na) - (Number.isNaN(nb) ? 0 : nb);
    },
    normalizeRow(row) {
      if (!row || typeof row !== "object") return row;
      const out = {
        ...row,
        department_code: this.pick(row, ["department_code", "departmentCode"]),
        department_name: this.pick(row, ["department_name", "departmentName"]),
        amount: this.pick(row, ["amount", "totalAmt", "total_amt"])
      };
      MONTH_COLUMNS.forEach((col) => {
        const n = col.prop.slice(-2);
        out[col.prop] = this.pick(row, [col.prop, "month" + n, "month" + String(Number(n))]);
      });
      if (out.amount == null) {
        out.amount = MONTH_COLUMNS.reduce((acc, col) => {
          const n = Number(out[col.prop]);
          return acc + (Number.isNaN(n) ? 0 : n);
        }, 0);
      }
      return out;
    },
    getList() {
      if (!this.queryParams.year) {
        this.$modal && this.$modal.msgWarning
          ? this.$modal.msgWarning("请选择查询年份")
          : this.$message.warning("请选择查询年份");
        return;
      }
      this.loading = true;
      listDeptAnnualConsume(this.buildQuery())
        .then((response) => {
          const rows = (response && response.rows) || [];
          this.inventoryList = (rows || []).map((r) => this.normalizeRow(r));
          this.total = response.total || 0;
          const psiSums =
            (response &&
              response.totalInfo &&
              response.totalInfo.params &&
              response.totalInfo.params.psiSums) ||
            {};
          this.grandTotalSums = this.normalizeRow(psiSums) || {};
          this.loading = false;
          this.$nextTick(() => this.updateTableHeight());
        })
        .catch((error) => {
          console.error("查询科室年度领用失败:", error);
          this.inventoryList = [];
          this.total = 0;
          this.grandTotalSums = {};
          this.loading = false;
          this.$nextTick(() => this.updateTableHeight());
        });
    },
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    handleSizeChange(val) {
      this.queryParams.pageSize = val;
      this.queryParams.pageNum = 1;
      this.getList();
    },
    handleCurrentChange(val) {
      this.queryParams.pageNum = val;
      this.getList();
    },
    handleSelectionChange(selection) {
      this.selectedRows = selection || [];
    },
    getTotalSummaries(param) {
      const { columns } = param;
      const sums = [];
      const src = this.grandTotalSums || {};
      columns.forEach((column, index) => {
        if (index === 0) {
          sums[index] = "合计";
          return;
        }
        const prop = column.property;
        if (!prop || SUM_AMT_PROPS.indexOf(prop) < 0) {
          sums[index] = "";
          return;
        }
        const v = src[prop] != null ? src[prop] : this.sumPage(prop);
        sums[index] = this.formatSummaryMoney(v);
      });
      return sums;
    },
    sumPage(prop) {
      return (this.inventoryList || []).reduce((acc, row) => {
        const n = Number(row[prop]);
        return acc + (Number.isNaN(n) ? 0 : n);
      }, 0);
    },
    sumRows(rows, prop) {
      return (rows || []).reduce((acc, row) => {
        const n = Number(row[prop]);
        return acc + (Number.isNaN(n) ? 0 : n);
      }, 0);
    },
    exportRows() {
      return (this.selectedRows && this.selectedRows.length)
        ? this.selectedRows
        : (this.inventoryList || []);
    },
    moneyNumber(val) {
      const n = Number(val);
      return Number.isNaN(n) ? 0 : n;
    },
    handleExport() {
      const rows = this.exportRows();
      if (!rows.length) {
        this.$message.warning("暂无数据可导出");
        return;
      }
      const useGrand = !(this.selectedRows && this.selectedRows.length);
      const previewRows = rows.map((r, idx) => {
        const line = {
          序号: idx + 1,
          科室编码: r.department_code || "",
          科室名称: r.department_name || ""
        };
        MONTH_COLUMNS.forEach((col) => {
          line[col.label] = this.moneyNumber(r[col.prop]);
        });
        line["金额"] = this.moneyNumber(r.amount);
        return line;
      });
      const summaryRow = { 序号: "合计", 科室编码: "", 科室名称: "" };
      MONTH_COLUMNS.forEach((col) => {
        const v = useGrand && this.grandTotalSums && this.grandTotalSums[col.prop] != null
          ? this.grandTotalSums[col.prop]
          : this.sumRows(rows, col.prop);
        summaryRow[col.label] = this.moneyNumber(v);
      });
      summaryRow["金额"] = this.moneyNumber(
        useGrand && this.grandTotalSums && this.grandTotalSums.amount != null
          ? this.grandTotalSums.amount
          : this.sumRows(rows, "amount")
      );
      const year = this.queryParams.year || currentYear();
      exportPreviewRowsToXlsx(previewRows, `dept_annual_consume_${year}_${new Date().getTime()}.xlsx`, {
        sheetName: "科室年度领用",
        summaryRow
      });
    },
    handlePrint() {
      const rows = this.exportRows();
      if (!rows.length) {
        this.$message.warning("暂无数据可打印");
        return;
      }
      const year = this.queryParams.year || currentYear();
      const useGrand = !(this.selectedRows && this.selectedRows.length);
      const head = ["序号", "科室编码", "科室名称"].concat(MONTH_COLUMNS.map((c) => c.label)).concat(["金额"]);
      const body = rows.map((r, idx) => {
        const cells = [String(idx + 1), r.department_code || "", r.department_name || ""]
          .concat(MONTH_COLUMNS.map((col) => this.formatMoney(r[col.prop]) || ""))
          .concat([this.formatMoney(r.amount) || ""]);
        return "<tr>" + cells.map((c, i) => {
          const cls = (i === 1 || i === 2) ? " class=\"left\"" : "";
          return "<td" + cls + ">" + escapeHtml(c) + "</td>";
        }).join("") + "</tr>";
      }).join("");
      const footCells = ["合计", "", ""].concat(MONTH_COLUMNS.map((col) => {
        const v = useGrand && this.grandTotalSums && this.grandTotalSums[col.prop] != null
          ? this.grandTotalSums[col.prop]
          : this.sumRows(rows, col.prop);
        return this.formatSummaryMoney(v);
      })).concat([
        this.formatSummaryMoney(
          useGrand && this.grandTotalSums && this.grandTotalSums.amount != null
            ? this.grandTotalSums.amount
            : this.sumRows(rows, "amount")
        )
      ]);
      const foot = "<tr>" + footCells.map((c) => "<td>" + escapeHtml(c) + "</td>").join("") + "</tr>";
      const html = "<!DOCTYPE html><html><head><meta charset=\"utf-8\"><title>科室年度领用</title><style>"
        + "body{font-family:Microsoft YaHei,sans-serif;font-size:12px;color:#222;margin:12px;}"
        + "h2{text-align:center;font-size:16px;margin:4px 0 12px;}"
        + "table{border-collapse:collapse;width:100%;}"
        + "th,td{border:1px solid #333;padding:4px 6px;text-align:center;white-space:nowrap;}"
        + "td.left{text-align:left;}th{background:#f1f5f9;}tfoot td{font-weight:700;background:#f8fafc;}"
        + "</style></head><body><h2>科室年度领用（" + escapeHtml(year) + "年）</h2><table><thead><tr>"
        + head.map((h) => "<th>" + escapeHtml(h) + "</th>").join("")
        + "</tr></thead><tbody>" + body + "</tbody><tfoot>" + foot + "</tfoot></table></body></html>";
      const win = window.open("", "_blank");
      if (!win) {
        this.$message.warning("无法打开打印窗口，请允许浏览器弹窗");
        return;
      }
      win.document.open();
      win.document.write(html);
      win.document.close();
      win.focus();
      setTimeout(() => {
        try {
          win.print();
        } catch (e) {
          this.$message.info("打印功能开发中");
        }
      }, 200);
    }
  }
};
</script>

<style>
body.inventory-query-fixed {
  overflow-y: hidden !important;
}
body.inventory-query-fixed .main-container {
  overflow-y: hidden !important;
}

.app-container.first-inventory-page.yj-stmt-query {
  padding-top: 4px !important;
  padding-left: 8px !important;
  padding-right: 8px !important;
  padding-bottom: 4px !important;
  display: flex;
  flex-direction: column;
  height: calc(100vh - 92px) !important;
  max-height: calc(100vh - 92px) !important;
  min-height: 0 !important;
  overflow: hidden !important;
  box-sizing: border-box !important;
}

.yj-stmt-query .pagination-wrapper {
  display: flex !important;
  align-items: center !important;
  flex-wrap: nowrap !important;
  flex: 0 0 auto !important;
  gap: 12px !important;
  margin-top: 4px !important;
  margin-bottom: 0 !important;
  padding: 4px 0 6px !important;
  min-height: 40px !important;
  overflow: visible !important;
}
.yj-stmt-query .pagination-wrapper .pagination-container {
  position: relative !important;
  height: auto !important;
  min-height: 32px !important;
  margin-top: 0 !important;
  margin-bottom: 0 !important;
  margin-left: auto !important;
  padding: 0 4px !important;
  flex: 0 0 auto !important;
  overflow: visible !important;
  background: transparent !important;
}
.yj-stmt-query .pagination-wrapper .pagination-container .el-pagination {
  position: relative !important;
  right: auto !important;
  padding: 0 !important;
  white-space: nowrap;
  display: flex !important;
  align-items: center !important;
  flex-wrap: nowrap !important;
}

.yj-stmt-query .yj-stmt-main-table .el-table__header-wrapper th,
.yj-stmt-query .yj-stmt-main-table .el-table__header-wrapper th.el-table__cell,
.yj-stmt-query .yj-stmt-main-table .el-table__fixed-header-wrapper th,
.yj-stmt-query .yj-stmt-main-table .el-table__fixed-header-wrapper th.el-table__cell {
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-size: 14px !important;
  font-weight: 700 !important;
  border-right-color: #e2e8f0 !important;
  border-bottom-color: #e2e8f0 !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  vertical-align: middle !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__header th.gutter {
  background-color: #f1f5f9 !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__header-wrapper th .cell,
.yj-stmt-query .yj-stmt-main-table .el-table__fixed-header-wrapper th .cell {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  height: 42px !important;
  line-height: 20px !important;
  box-sizing: border-box !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__body td.el-table__cell {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  box-sizing: border-box !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__body td.el-table__cell > .cell {
  height: 42px !important;
  line-height: 20px !important;
  display: flex !important;
  align-items: center !important;
  box-sizing: border-box !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__body tr:hover > td {
  background-color: #D6EBFF !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__footer-wrapper td.el-table__cell {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__footer-wrapper td.el-table__cell > .cell {
  height: 42px !important;
  line-height: 20px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
}

.yj-stmt-query .yj-stmt-main-table.el-table {
  position: relative;
}
.yj-stmt-query .yj-stmt-main-table th.yj-select-col,
.yj-stmt-query .yj-stmt-main-table td.yj-select-col,
.yj-stmt-query .yj-stmt-main-table th.el-table-column--selection,
.yj-stmt-query .yj-stmt-main-table td.el-table-column--selection {
  position: sticky !important;
  left: 0 !important;
  z-index: 3;
  box-sizing: border-box !important;
  border-right: 1px solid #e2e8f0;
  text-align: center !important;
}
.yj-stmt-query .yj-stmt-main-table th.yj-index-col,
.yj-stmt-query .yj-stmt-main-table td.yj-index-col {
  position: sticky !important;
  left: 48px !important;
  z-index: 3;
  box-sizing: border-box !important;
  border-right: 1px solid #e2e8f0;
  text-align: center !important;
}
.yj-stmt-query .yj-stmt-main-table th.yj-select-col,
.yj-stmt-query .yj-stmt-main-table th.el-table-column--selection,
.yj-stmt-query .yj-stmt-main-table th.yj-index-col,
.yj-stmt-query .yj-stmt-main-table .el-table__footer-wrapper td.yj-select-col,
.yj-stmt-query .yj-stmt-main-table .el-table__footer-wrapper td.el-table-column--selection,
.yj-stmt-query .yj-stmt-main-table .el-table__footer-wrapper td.yj-index-col {
  z-index: 4;
  background-color: #f1f5f9 !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__footer-wrapper td.yj-select-col,
.yj-stmt-query .yj-stmt-main-table .el-table__footer-wrapper td.el-table-column--selection {
  position: sticky !important;
  left: 0 !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__footer-wrapper td.yj-index-col {
  position: sticky !important;
  left: 48px !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__body tr:not(:hover) > td.yj-select-col,
.yj-stmt-query .yj-stmt-main-table .el-table__body tr:not(:hover) > td.el-table-column--selection,
.yj-stmt-query .yj-stmt-main-table .el-table__body tr:not(:hover) > td.yj-index-col {
  background-color: #fff !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__body tr.el-table__row--striped:not(:hover) > td.yj-select-col,
.yj-stmt-query .yj-stmt-main-table .el-table__body tr.el-table__row--striped:not(:hover) > td.el-table-column--selection,
.yj-stmt-query .yj-stmt-main-table .el-table__body tr.el-table__row--striped:not(:hover) > td.yj-index-col {
  background-color: #fafafa !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__body tr:hover > td.yj-select-col,
.yj-stmt-query .yj-stmt-main-table .el-table__body tr:hover > td.el-table-column--selection,
.yj-stmt-query .yj-stmt-main-table .el-table__body tr:hover > td.yj-index-col {
  background-color: #D6EBFF !important;
}
.yj-stmt-query .yj-stmt-main-table td.yj-select-col .cell,
.yj-stmt-query .yj-stmt-main-table td.el-table-column--selection .cell,
.yj-stmt-query .yj-stmt-main-table td.yj-index-col .cell,
.yj-stmt-query .yj-stmt-main-table th.yj-select-col .cell,
.yj-stmt-query .yj-stmt-main-table th.el-table-column--selection .cell,
.yj-stmt-query .yj-stmt-main-table th.yj-index-col .cell {
  background-color: transparent !important;
  justify-content: center !important;
  text-align: center !important;
  width: 100%;
}
.yj-stmt-query .yj-stmt-main-table .col-serial-center-text {
  display: inline-block;
  width: 100%;
  text-align: center;
}
.yj-stmt-query .yj-stmt-main-table .el-table__body tr.el-table__row,
.yj-stmt-query .yj-stmt-main-table .el-table__body tr.el-table__row:hover {
  transition: none !important;
  transform: none !important;
  box-shadow: none !important;
}

.yj-stmt-query .yj-stmt-main-table .el-table__body-wrapper::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__body-wrapper::-webkit-scrollbar:horizontal {
  height: 12px !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb {
  background: #909090 !important;
  border-radius: 4px !important;
}
.yj-stmt-query .yj-stmt-main-table .el-table__body-wrapper::-webkit-scrollbar-track {
  background: #e8e8e8 !important;
  border-radius: 4px !important;
}
</style>

<style scoped>
.app-container {
  margin-top: 0;
  padding-top: 0 !important;
  display: flex;
  flex-direction: column;
  height: 100%;
  max-height: 100%;
  min-height: 0;
  overflow: hidden;
  box-sizing: border-box;
}

.list-query-panel .el-form .query-row-first {
  margin-bottom: 0;
}
.list-query-panel .el-form .query-row-first-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  width: 100%;
}
.list-query-panel .el-form .query-row-first-inner > .el-form-item {
  margin-bottom: 0 !important;
  margin-right: 0 !important;
  display: inline-flex;
  align-items: center;
}
.list-query-panel .el-form .apply-query-field {
  width: 170px;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
}
.list-query-panel .el-form .query-row-first-inner .more-search-select-wrap.apply-query-field > * {
  width: 100%;
}
.list-query-panel .el-form .query-row-first-inner .query-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  height: 32px;
}
.list-query-panel .el-form .query-row-first-inner .query-actions .el-button {
  margin: 0 !important;
}
.list-query-panel .el-form .query-year-form-item {
  margin-bottom: 0 !important;
  margin-right: 0 !important;
}
.list-query-panel .el-form .query-year-form-item .el-form-item__label {
  line-height: 32px;
  padding: 0 8px 0 0;
}
.list-query-panel .el-form .query-year-form-item .el-form-item__content {
  line-height: 32px;
}
.list-query-panel .el-form .query-year-picker.el-date-editor {
  width: 140px;
}

.form-fields-container {
  margin-bottom: 4px;
  margin-top: 0;
  flex: 0 0 auto;
}

.ctk-list-toolbar.list-toolbar {
  margin-top: 0 !important;
  margin-bottom: 4px !important;
  flex: 0 0 auto;
  flex-wrap: nowrap !important;
  align-items: center !important;
}

.table-container {
  margin-top: 0;
  margin-bottom: 0;
  overflow: hidden;
  width: 100%;
  min-width: 0;
  min-height: 0;
  position: relative;
  flex: 1 1 auto;
}
</style>
